"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  config,
  frameUrl,
  type FrameState,
  type Manifest,
} from "../../lib/cinematic/cinematicConfig";
import { startSequence } from "../../lib/cinematic/sequence";
import styles from "./CinematicSequence.module.css";

type Connection = EventTarget & { saveData?: boolean };
type Props = {
  manifest: Manifest;
  base: string;
  onFrame?: (state: FrameState) => void;
  embedded?: boolean;
  scrollScreens?: number;
  className?: string;
  children?: ReactNode;
};

export default function CinematicSequence({
  manifest,
  base,
  onFrame,
  embedded = false,
  scrollScreens = config.scrollScreens,
  className = "",
  children,
}: Props) {
  const Track = embedded ? "div" : "main";
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const retry = useRef<HTMLDivElement>(null);
  const player = useRef<ReturnType<typeof startSequence> | null>(null);
  const [manual, setManual] = useState<boolean | null>(null);
  const [chapter, setChapter] = useState(0);
  const [fallback, setFallback] = useState(false);
  const firstLayout = useRef(true);
  const callback = useRef(onFrame);
  callback.current = onFrame;

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: Connection })
      .connection;
    const sync = () => setManual(motion.matches || !!connection?.saveData);
    motion.addEventListener("change", sync);
    connection?.addEventListener("change", sync);
    sync();
    return () => {
      motion.removeEventListener("change", sync);
      connection?.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (manual === null || fallback) return;
    // Save-Data is only available after hydration. A browser may already
    // have followed a fragment before the long track collapses to a still.
    if (embedded && firstLayout.current && manual && location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({
        behavior: "instant",
        block: "start",
      });
    }
    firstLayout.current = false;
    const context = canvas.current?.getContext("2d", { alpha: false });
    if (!context) {
      setFallback(true);
      return;
    }
    const view = stage.current!;
    const surface = canvas.current!;
    const retryPanel = retry.current!;
    let lastStatus = "",
      lastLabel = "";
    player.current = startSequence({
      manifest,
      base,
      manual,
      embedded,
      context,
      track: track.current!,
      stage: view,
      onChange(state) {
        if (state.status !== lastStatus) {
          lastStatus = state.status;
          view.dataset.loading = String(state.status === "loading");
          retryPanel.hidden = state.status !== "unavailable";
        }
        if (lastLabel !== state.chapter.name) {
          lastLabel = state.chapter.name;
          surface.setAttribute("aria-label", "Padmapur — " + lastLabel);
        }
        callback.current?.(state);
      },
    });
    return () => {
      player.current?.dispose();
      player.current = null;
    };
  }, [manifest, base, manual, fallback, embedded]);
  useEffect(() => {
    if (manual) player.current?.select(chapter);
  }, [chapter, manual]);

  const poster = (
    <img
      src={frameUrl(base, manifest, manifest.posterFrame)}
      alt={embedded ? "A drop falling from cupped hands" : "Padmapur Kumbha Jal collection"}
      className={styles.frame}
    />
  );
  return (
    <Track
      id={embedded ? "film" : undefined}
      role={embedded ? "region" : undefined}
      ref={track}
      className={styles.sequence + " " + className}
      data-cinematic=""
      data-initializing={manual === null}
      data-manual={!!manual || fallback}
      style={{
        height:
          manual || fallback
            ? "100dvh"
            : "calc(100dvh + " + scrollScreens * 100 + "svh)",
      }}
      aria-label={embedded ? "From Trimbakeshwar to the Godavari" : "Padmapur — From the Godavari to your home"}
    >
      <div className={embedded ? "reel" : undefined} style={embedded ? undefined : {display: "contents"}}>
        <div className={styles.stage} ref={stage} data-loading="true">
          {children}
          {fallback ? (
            poster
          ) : (
            <>
              <canvas
                ref={canvas}
                className={styles.frame}
                role="img"
                aria-label="Padmapur film"
                aria-describedby="cinematic-help"
              />
              <span id="cinematic-help" className={styles.sr}>
                {manual
                  ? "Choose a chapter to view its still image."
                  : "Scroll down or up, or use the arrow keys, to move forward and backward through the film."}
              </span>
              <div aria-hidden="true" className={styles.loader} />
              <div className={styles.error} hidden ref={retry} role="status">
                <span>This frame is unavailable.</span>
                <button type="button" onClick={() => player.current?.retry()}>
                  Retry
                </button>
              </div>
              {manual && (
                <div
                  className={styles.stills}
                  role="group"
                  aria-label="Story stills"
                >
                  <button
                    aria-label="Previous chapter"
                    disabled={!chapter}
                    onClick={() => setChapter((c) => c - 1)}
                  >
                    ←
                  </button>
                  <select
                    aria-label="Chapter"
                    value={chapter}
                    onChange={(e) => setChapter(Number(e.target.value))}
                  >
                    {manifest.chapters.map((c, i) => (
                      <option key={c.firstFrame} value={i}>
                        {String(i + 1).padStart(2, "0")} · {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    aria-label="Next chapter"
                    disabled={chapter === manifest.chapters.length - 1}
                    onClick={() => setChapter((c) => c + 1)}
                  >
                    →
                  </button>
                </div>
              )}
              <noscript>{poster}</noscript>
            </>
          )}
        </div>
      </div>
    </Track>
  );
}
