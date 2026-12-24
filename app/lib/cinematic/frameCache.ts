import { type DecodedFrame, loadFrame } from "./frameLoader";
import { frameUrl, type Manifest } from "./cinematicConfig";

type Budget = { capacity: number; concurrent: number };

// Only this class owns decoded frames. The canvas retains pixels, not
// ownership of a bitmap. Its most recent source stays pinned for resizing.
export class FrameCache {
  private frames = new Map<number, DecodedFrame>();
  private pending = new Map<number, AbortController>();
  private failures = new Map<number, number>();
  private wanted = new Set<number>();
  private goals = new Set<number>();
  private pinned: number | null = null;
  private disposed = false;
  private limit = 1;
  latency = 0;
  failedRequests = 0;

  constructor(
    private readonly manifest: Manifest,
    private readonly base: string,
    private readonly wake: () => void,
  ) {}

  get size() {
    return this.frames.size;
  }
  get inFlight() {
    return this.pending.size;
  }
  hasFailed(frame: number) {
    return (this.failures.get(frame) ?? 0) >= 2;
  }

  // Rebuild a small priority list, never an ever-growing request queue.
  // Fill near neighbours in both directions, favouring the scroll direction.
  seek(
    target: number,
    step: number,
    budget: Budget,
    jumping: boolean,
    manual: boolean,
  ) {
    this.limit = budget.capacity;
    const order = [target];
    if (!manual) {
      const count = jumping ? Math.min(3, budget.capacity) : budget.capacity;
      const add = (n: number) => {
        if (
          n >= this.manifest.firstFrame &&
          n <= this.manifest.lastFrame &&
          order.length < count
        )
          order.push(n);
      };
      let ahead = 0,
        behind = 0;
      while (order.length < count && order.length < this.manifest.frameCount) {
        add(target + step * ++ahead);
        add(target - step * ++behind);
        add(target + step * ++ahead);
        add(target + step * ++ahead);
      }
      // A fast scrub can outrun a fetch + decode. Keep the closest ready
      // goal and one running request on the way to the cursor. Otherwise
      // continuous input can cancel every decode and freeze the canvas.
      if (jumping && !this.frames.has(target)) {
        let ready: number | undefined;
        let running: number | undefined;
        this.goals.forEach((n) => {
          if ((target - n) * step <= 0) return;
          if (this.pinned !== null && (n - this.pinned) * step <= 0) return;
          if (this.frames.has(n)) {
            if (ready === undefined || (n - ready) * step > 0) ready = n;
          } else if (
            running === undefined &&
            this.pending.get(n)?.signal.aborted === false
          ) {
            running = n;
          }
        });
        for (const n of [ready, running]) {
          if (
            n !== undefined &&
            !order.includes(n) &&
            order.length < this.limit - 1
          )
            order.push(n);
        }
      }
    }
    // Reserve a slot when the last good image is outside the new window.
    if (
      this.pinned !== null &&
      !order.includes(this.pinned) &&
      order.length === this.limit
    )
      order.pop();
    this.wanted = new Set(order);
    this.goals.forEach((n) => {
      if (!this.wanted.has(n)) this.goals.delete(n);
    });
    this.goals.add(target);
    this.evict();
    // A decode may already be running when cancelled. Count its slot until
    // its promise settles and close any late bitmap rather than drawing it.
    this.pending.forEach((controller, n) => {
      if (!this.wanted.has(n)) controller.abort();
    });
    for (const n of order) {
      if (this.pending.size >= budget.concurrent) break;
      if (this.frames.has(n) || this.pending.has(n) || this.hasFailed(n))
        continue;
      if (manual || jumping || !this.frames.size) {
        // Give a cold or distant target the first connection.
        if (!this.frames.has(target) && !this.hasFailed(target) && n !== target)
          break;
      }
      this.start(n);
    }
  }

  private start(n: number) {
    const ctrl = new AbortController();
    this.pending.set(n, ctrl);
    const started = performance.now();
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      ctrl.abort();
    }, 12000);
    const url = frameUrl(this.base, this.manifest, n);
    loadFrame(url, ctrl.signal, this.failures.has(n))
      .then((frame) => {
        if (this.disposed || ctrl.signal.aborted || !this.wanted.has(n)) {
          frame.release();
          if (timedOut) throw new Error("Frame timeout");
          return;
        }
        this.latency = performance.now() - started;
        this.frames.set(n, frame);
        this.failures.delete(n);
      })
      .catch(() => {
        if (this.disposed || (ctrl.signal.aborted && !timedOut)) return;
        this.failedRequests++;
        this.failures.set(n, (this.failures.get(n) ?? 0) + 1);
      })
      .finally(() => {
        clearTimeout(timeout);
        this.pending.delete(n);
        if (!this.disposed) this.wake();
      });
  }

  // During decoding, advance only toward the current goal, never past it.
  // An unavailable frame can settle on either immediate neighbour.
  best(target: number, displayed: number | null) {
    if (this.frames.has(target)) return target;
    let best = displayed;
    let distance = displayed === null ? Infinity : Math.abs(target - displayed);
    this.frames.forEach((_, n) => {
      if (displayed === null && !this.hasFailed(target) && !this.goals.has(n))
        return;
      const delta = Math.abs(target - n);
      if (delta >= distance) return;
      if (
        !this.hasFailed(target) &&
        displayed !== null &&
        (n - target) * (displayed - target) < 0
      )
        return;
      distance = delta;
      best = n;
    });
    return best;
  }

  pin(n: number) {
    this.pinned = n;
    const frame = this.frames.get(n)!;
    return frame.image;
  }

  retry(target: number) {
    if (this.failures.has(target)) this.failures.set(target, 0);
  }

  private evict() {
    this.frames.forEach((frame, n) => {
      if (n !== this.pinned && !this.wanted.has(n)) {
        frame.release();
        this.frames.delete(n);
      }
    });
  }

  suspend() {
    this.wanted.clear();
    this.goals.clear();
    this.pending.forEach((ctrl) => ctrl.abort());
    this.evict();
  }

  dispose() {
    this.disposed = true;
    this.pinned = null;
    this.suspend();
    this.failures.clear();
  }
}
