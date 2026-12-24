import { clamp, config, type Manifest } from "./cinematicConfig";

// Keep the geometry independent of pacing. The native page scroll may
// start above this sequence or end below it in a future embedded route.
export class ScrollController {
  private distance = 0;
  private last = 0;
  constructor(
    private track: HTMLElement,
    private viewport: HTMLElement,
  ) {}

  read() {
    const rect = this.track.getBoundingClientRect();
    const distance = Math.max(
      1,
      rect.height - this.viewport.getBoundingClientRect().height,
    );
    const resized = this.distance !== 0 && distance !== this.distance;
    this.distance = distance;
    if (resized && this.last >= 0 && this.last <= 1) {
      // Store the fraction before the browser clamps scrollY on rotation.
      const top = window.scrollY + rect.top + this.last * distance;
      window.scrollTo({ top, behavior: "instant" });
      return this.last;
    }
    this.last = -rect.top / distance;
    return clamp(this.last);
  }
}

// The homepage crops 16:9 artwork to cover the viewport. Follow the
// painted frame (even when buffering or reversing), never a wall clock.
function focalPosition(frame: number, aspect: number) {
  // Fade the offset from full at 2:3 to zero at 4:3. A portrait
  // tablet has enough room to include both wrist and drop.
  const portrait = clamp((4 / 3 - aspect) / (4 / 3 - 2 / 3));
  if (!portrait) return "";

  function ease(start: number, end: number) {
    const t = clamp((frame - start) / (end - start));
    return t * t * (3 - 2 * t);
  }

  // Godavari v2. Follow the reflected sunlight into the diya flame.
  const flame = ease(124, 161) - ease(214, 250);
  // Ease from the mother's profile to her wrist. The bangles and the
  // drop cannot fit together on a phone. Recenter before the paper reveal.
  const wrist = ease(330, 341);
  const profile = ease(266, 290) - wrist;
  const bangles = wrist - ease(341, 359);
  const shift = (33 * flame - 14 * profile - 40 * bangles) * portrait;
  return shift ? `${(50 + shift).toFixed(2)}% 50%` : "";
}

export function paint(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  manifest: Manifest,
  frame: number,
) {
  const canvas = ctx.canvas;
  const embedded = canvas.closest("#film");
  const fit = embedded ? Math.max : Math.min;
  const { clientWidth, clientHeight } = canvas;
  const scale = fit(clientWidth / manifest.width, clientHeight / manifest.height);
  if (!scale) return;
  if (embedded) {
    canvas.style.objectPosition = focalPosition(frame, clientWidth / clientHeight);
  }
  // Keep a source-aspect backing store. CSS handles the surrounding matte
  // without allocating a second full-height portrait bitmap.
  const density = Math.min(
    1,
    scale * Math.min(window.devicePixelRatio || 1, config.pixelRatioLimit),
  );
  const width = Math.max(1, Math.round(manifest.width * density));
  const height = Math.max(1, Math.round(manifest.height * density));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    ctx.imageSmoothingQuality = "high";
  }
  ctx.drawImage(image, 0, 0, width, height);
}
