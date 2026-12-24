import {
  chapterAt,
  config,
  frameAt,
  type Direction,
  type FrameState,
  type Manifest,
} from "./cinematicConfig";
import { FrameCache } from "./frameCache";
import { paint, ScrollController } from "./scrollController";
import type { createDiagnostics } from "./diagnostics";

type Options = {
  track: HTMLElement;
  stage: HTMLElement;
  context: CanvasRenderingContext2D;
  manifest: Manifest;
  base: string;
  manual: boolean;
  embedded: boolean;
  onChange: (state: FrameState) => void;
};

export function startSequence({
  track,
  stage,
  context,
  manifest,
  base,
  manual,
  embedded,
  onChange,
}: Options) {
  let scroll = new ScrollController(track, stage);
  const bounds = track.getBoundingClientRect();
  let inView = !embedded || (bounds.bottom > 0 && bounds.top < innerHeight);
  const small = window.matchMedia(
    "(max-width: 760px), (pointer: coarse), (max-height: 540px)",
  );
  const cache = new FrameCache(manifest, base, schedule);
  let debug: ReturnType<typeof createDiagnostics> | undefined;
  let frameId = 0,
    idleTimer = 0;
  let disposed = false,
    paused = document.hidden || !inView,
    dirty = true,
    jumping = false;
  let previous: number | undefined,
    displayed: number | null = null;
  let direction: Direction = "idle",
    step = 1,
    selected = 0;
  let target = manifest.firstFrame;

  function schedule() {
    if (!frameId && !disposed && !paused)
      frameId = requestAnimationFrame(render);
  }

  function render() {
    frameId = 0;
    // A skip can arrive one animation frame before IntersectionObserver.
    // Don't fetch the end of the film behind the product page.
    if (embedded && track.getBoundingClientRect().bottom <= 0) return;
    const budget = manual
      ? config.stills
      : small.matches
        ? config.mobile
        : config.desktop;
    const chapter = manifest.chapters[selected];
    const still =
      selected === manifest.chapters.length - 1
        ? manifest.posterFrame
        : Math.round((chapter.firstFrame + chapter.lastFrame) / 2);
    const progress = manual
      ? (still - manifest.firstFrame) / Math.max(1, manifest.frameCount - 1)
      : scroll.read();
    const next = frameAt(manifest, progress);
    if (!manual && previous !== undefined && previous !== progress) {
      step = progress > previous ? 1 : -1;
      direction = step === 1 ? "forward" : "reverse";
      jumping = Math.abs(next - target) > Math.max(2, budget.capacity / 4);
      clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        direction = "idle";
        jumping = false;
        schedule();
      }, 100);
    }
    previous = progress;
    target = next;
    cache.seek(target, step, budget, jumping, manual);
    const candidate = cache.best(target, displayed);
    const changed = candidate !== null && candidate !== displayed;
    if (candidate !== null && (changed || dirty)) {
      // The only write site. A network completion can wake this loop,
      // never replace a newer frame by drawing its own result.
      paint(context, cache.pin(candidate), manifest, candidate);
      displayed = candidate;
      dirty = false;
    }
    const state: FrameState = {
      ...chapterAt(manifest, target),
      progress,
      target,
      displayed,
      direction,
      status:
        displayed === target
          ? "ready"
          : cache.hasFailed(target)
            ? "unavailable"
            : displayed === null
              ? "loading"
              : "buffering",
    };
    onChange(state);
    debug?.update(state, cache, changed);
  }

  function resize() {
    dirty = true;
    schedule();
  }
  function suspend() {
    paused = true;
    cancelAnimationFrame(frameId);
    frameId = 0;
    clearTimeout(idleTimer);
    jumping = false;
    direction = "idle";
    cache.suspend();
  }
  function resume() {
    if (document.hidden || !inView) return;
    paused = false;
    resize();
  }
  function visibility() {
    if (document.hidden) suspend();
    else resume();
  }
  function retry() {
    cache.retry(target);
    schedule();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  observer.observe(track);
  // Offscreen, stop decoding and keep only the last painted bitmap.
  // Returning from the page should use the new geometry after a resize.
  const visibilityObserver = embedded
    ? new IntersectionObserver(([entry]) => {
        if (disposed || inView === entry.isIntersecting) return;
        inView = entry.isIntersecting;
        if (inView) {
          scroll = new ScrollController(track, stage);
          resume();
        } else suspend();
      }, { rootMargin: "-1px 0px 0px" })
    : null;
  visibilityObserver?.observe(track);
  if (!manual) window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", resize);
  window.addEventListener("pagehide", suspend);
  window.addEventListener("pageshow", resume);
  window.addEventListener("online", retry);
  document.addEventListener("visibilitychange", visibility);
  small.addEventListener("change", resize);
  if (
    process.env.NODE_ENV === "development" &&
    new URLSearchParams(location.search).get("debug") === "1"
  ) {
    import("./diagnostics").then(({ createDiagnostics }) => {
      if (disposed) return;
      debug = createDiagnostics(stage, manifest);
      schedule();
    });
  }
  schedule();

  return {
    retry,
    select(index: number) {
      selected = index;
      schedule();
    },
    dispose() {
      disposed = true;
      suspend();
      cache.dispose();
      debug?.destroy();
      observer.disconnect();
      visibilityObserver?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pagehide", suspend);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", visibility);
      small.removeEventListener("change", resize);
    },
  };
}
