import type { FrameCache } from "./frameCache";
import type { FrameState, Manifest } from "./cinematicConfig";

// Loaded only by a development build with ?debug=1. Counts new source
// frames painted during the last second rather than counting RAF callbacks.
export function createDiagnostics(stage: HTMLElement, manifest: Manifest) {
  const panel = document.createElement("aside");
  panel.setAttribute("aria-label", "Cinematic diagnostics");
  panel.dataset.cinematicDebug = "";
  panel.style.cssText =
    "position:absolute;left:max(12px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));max-width:calc(100% - 24px);padding:10px 13px;background:#0d090be8;color:#f8ead3;border:1px solid #e4c48866;border-radius:5px;font:12px/1.5 ui-monospace,Consolas,monospace;white-space:pre-wrap;pointer-events:none;z-index:2;text-align:left";
  if (stage.parentElement?.dataset.manual === "true")
    panel.style.bottom = "max(90px, calc(72px + env(safe-area-inset-bottom)))";
  stage.appendChild(panel);
  const times: number[] = [];
  let clear = 0;
  let lines = "";
  const number = (frame: number | null) =>
    frame === null ? "----" : String(frame).padStart(4, "0");
  const rate = () => {
    clearTimeout(clear);
    const now = performance.now();
    while (times.length && times[0] <= now - 1000) times.shift();
    panel.textContent = lines + "\nDrawn  " + times.length + " fps";
    if (times.length)
      clear = window.setTimeout(rate, Math.max(20, times[0] + 1001 - now));
  };
  return {
    update(s: FrameState, cache: FrameCache, drew: boolean) {
      if (drew) times.push(performance.now());
      const mib = (cache.size * manifest.width * manifest.height) / 1048576;
      Object.assign(panel.dataset, {
        target: s.target,
        displayed: s.displayed ?? 0,
        cache: cache.size,
        pending: cache.inFlight,
        failed: cache.failedRequests,
        chapter: s.chapter.name,
        direction: s.direction,
      });
      lines = [
        "Target " + number(s.target) + "   Displayed " + number(s.displayed),
        "Scroll " + (s.progress * 100).toFixed(2) + "%   " + s.direction,
        s.chapter.name + "   " + (s.chapterProgress * 100).toFixed(1) + "%",
        "Cache  " + cache.size + "   ~" + mib.toFixed(1) + " MiB decoded",
        "Pending " + cache.inFlight + "   Failed " + cache.failedRequests,
        "Load   " + Math.round(cache.latency) + " ms   " + s.status,
      ].join("\n");
      rate();
    },
    destroy() {
      clearTimeout(clear);
      panel.remove();
    },
  };
}
