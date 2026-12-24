"use client";

import { useRef, type ReactNode } from "react";
import { ArrowDown, ArrowDownRight } from "lucide-react";
import manifest from "../../../public/cinematic/godavari-v2/manifest.json";
import type { FrameState } from "../../lib/cinematic/cinematicConfig";
import CinematicSequence from "./CinematicSequence";
import styles from "./OpeningFilm.module.css";

// The homepage takes the story up to the falling drop. The complete
// 840-frame sequence retains the original manifest on /cinematic-preview.
const last = 361;
const journey = {
  ...manifest, frameCount: last, lastFrame: last, posterFrame: last,
  durationSeconds: last / manifest.fps,
  chapters: manifest.chapters.filter(c => c.firstFrame <= last)
    .map(c => ({...c, lastFrame: Math.min(last, c.lastFrame)})),
};

export default function OpeningFilm({children}: {children: ReactNode}) {
  const overlay = useRef<HTMLDivElement>(null);
  function update({progress, displayed, target}: FrameState) {
    const node = overlay.current;
    if (!node) return;
    const n = displayed ?? target;
    const label = journey.chapters.find(c => n <= c.lastFrame)?.name || "";
    const live = node.querySelector("[data-caption]")!;
    if (live.textContent !== label) live.textContent = label;
    node.style.setProperty("--played", String(progress));
    node.toggleAttribute("data-offering", n >= 338);
    node.toggleAttribute("data-end", target === last);
  }
  return (
    <CinematicSequence embedded manifest={journey} base="/cinematic/godavari-v2"
      className={styles.opening} onFrame={update} scrollScreens={3.6}>
      <div className={styles.overlay} data-playhead="" ref={overlay}>
        <div className={styles.story}>
          <span className="eyebrow" data-caption="">Trimbakeshwar</span>
          <h2>I still hear<br/>her bangles.</h2>
          {children}
        </div>
        <a href="#legend" className={styles.skip}>
          <span>Skip intro</span><span>Follow the drop</span><ArrowDownRight/>
        </a>
        <a className={styles.toCollection} href="#editions">See editions <ArrowDown/></a>
        <div className={styles.progress} aria-hidden="true"/>
      </div>
    </CinematicSequence>
  );
}
