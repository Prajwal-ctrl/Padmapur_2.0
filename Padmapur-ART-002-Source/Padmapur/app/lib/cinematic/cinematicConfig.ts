export interface Chapter {
  name: string;
  firstFrame: number;
  lastFrame: number;
  startSeconds: number;
}

export interface Manifest {
  width: number;
  height: number;
  fps: number;
  durationSeconds: number;
  frameCount: number;
  firstFrame: number;
  lastFrame: number;
  filenamePattern: string;
  posterFrame: number;
  chapters: Chapter[];
}

export const config = {
  scrollScreens: 12,
  pixelRatioLimit: 1.5,
  desktop: { capacity: 18, concurrent: 4 },
  mobile: { capacity: 7, concurrent: 2 },
  stills: { capacity: 2, concurrent: 1 },
};

export type Direction = "forward" | "reverse" | "idle";
export interface FrameState {
  target: number;
  displayed: number | null;
  progress: number;
  chapter: Chapter;
  chapterProgress: number;
  direction: Direction;
  status: "loading" | "buffering" | "ready" | "unavailable";
}

export const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function frameAt(manifest: Manifest, progress: number) {
  return (
    manifest.firstFrame +
    Math.round(clamp(progress) * (manifest.frameCount - 1))
  );
}

export function chapterAt(manifest: Manifest, frame: number) {
  const chapter = manifest.chapters.find((c) => frame <= c.lastFrame)!;
  const span = chapter.lastFrame - chapter.firstFrame;
  return {
    chapter,
    chapterProgress: span ? clamp((frame - chapter.firstFrame) / span) : 1,
  };
}

export function frameUrl(base: string, manifest: Manifest, frame: number) {
  const path = manifest.filenamePattern.replace(/%0(\d+)d/, (_, digits) =>
    String(frame).padStart(Number(digits), "0"),
  );
  return base + "/" + path;
}
