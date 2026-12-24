"use client";

import { useLayoutEffect, useRef, useState } from "react";
import {
  Maximize,
  Minimize,
  Minus,
  Plus,
  RotateCcw,
  X,
  MoveHorizontal,
  Scan,
} from "lucide-react";
import { asset } from "../lib/cinema";
import type { Studio } from "./viewerStudio";
import Lotus from "./Lotus";
import styles from "./Inspect.module.css";

type Product = { name: string; id: string; model: string; img: string };

function lockPage(dialog: HTMLDialogElement, opener: HTMLElement | null) {
  const root = document.documentElement;
  const { scrollX: left, scrollY: top } = window;
  const { overflow, paddingRight, scrollBehavior } = root.style;
  // clientWidth includes the reserved scrollbar gutter after locking in
  // Chromium. Measure the layout box to avoid compensating for it twice.
  const width = root.getBoundingClientRect().width;
  const header = document.querySelector("header");
  const headerRight = header?.style.right ?? "";
  root.style.scrollBehavior = "auto";
  window.scrollTo({ left, top, behavior: "instant" });
  root.style.overflow = "hidden";
  const gap = root.getBoundingClientRect().width - width;
  if (gap > 0) {
    root.style.paddingRight =
      parseFloat(getComputedStyle(root).paddingRight) + gap + "px";
    if (header) header.style.right = gap + "px";
  }
  // Native modality makes the rest of the page inert. OrbitControls owns canvas gestures.
  function block(event: Event) {
    if (!(event.target instanceof HTMLCanvasElement) && event.cancelable)
      event.preventDefault();
  }
  document.addEventListener("wheel", block, { passive: false });
  document.addEventListener("touchmove", block, { passive: false });
  dialog.showModal();
  return () => {
    document.removeEventListener("wheel", block);
    document.removeEventListener("touchmove", block);
    dialog.close();
    Object.assign(root.style, { overflow, paddingRight });
    if (header && gap > 0) header.style.right = headerRight;
    opener?.focus({ preventScroll: true });
    window.scrollTo({ left, top, behavior: "instant" });
    root.style.scrollBehavior = scrollBehavior;
  };
}

export default function Inspect({
  item,
  trigger,
  close,
}: {
  item: Product;
  trigger: React.RefObject<HTMLButtonElement>;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const studio = useRef<Studio | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  const [full, setFull] = useState(false);
  const [canExpand, setCanExpand] = useState(false);
  const [closing, setClosing] = useState(false);
  const timer = useRef<number>();
  const [first, second] = item.name.split(" ");
  const ready = status === "ready";

  useLayoutEffect(() => {
    const element = panel.current!;
    const c = canvas.current!;
    const unlock = lockPage(dialog.current!, trigger.current);
    const controller = new AbortController();
    const { signal } = controller;
    const sync = () => setFull(document.fullscreenElement === element);
    setCanExpand(
      Boolean(document.fullscreenEnabled && element.requestFullscreen),
    );
    document.addEventListener("fullscreenchange", sync);

    function fallback(event?: Event) {
      event?.preventDefault();
      if (signal.aborted) return;
      controller.abort();
      studio.current = null;
      setStatus("failed");
    }
    c.addEventListener("webglcontextlost", fallback);
    async function load() {
      if (!window.WebGL2RenderingContext) return fallback();
      const { createStudio } = await import("./viewerStudio");
      if (signal.aborted) return;
      const view = await createStudio(c, asset(item.model), signal);
      if (!signal.aborted && view) {
        studio.current = view;
        setStatus("ready");
      }
    }
    load().catch(() => fallback());
    return () => {
      clearTimeout(timer.current);
      c.removeEventListener("webglcontextlost", fallback);
      document.removeEventListener("fullscreenchange", sync);
      controller.abort();
      studio.current = null;
      unlock();
    };
  }, [item, trigger]);

  function dismiss() {
    if (closing) return;
    if (document.fullscreenElement === panel.current)
      void document.exitFullscreen().catch(() => {});
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return close();
    setClosing(true);
    timer.current = window.setTimeout(close, 170);
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label={"Inspect " + item.name}
      aria-modal="true"
      data-closing={closing}
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          dismiss();
          return;
        }
        if (e.key === "Tab") {
          const list = Array.from(
            e.currentTarget.querySelectorAll<HTMLElement>(
              "button:enabled, canvas[tabindex='0']",
            ),
          );
          const index = list.indexOf(document.activeElement as HTMLElement);
          e.preventDefault();
          list[
            (index + (e.shiftKey ? -1 : 1) + list.length) % list.length
          ].focus({ preventScroll: true });
        } else if (
          ready &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          studio.current?.key(e.key)
        ) {
          e.preventDefault();
        }
      }}
    >
      <div ref={panel} className={styles.panel}>
        <div className={styles.top}>
          <div className={styles.mark}>
            <Lotus />
            Padmapur
          </div>
          {canExpand && (
            <button
              type="button"
              aria-label={full ? "Exit fullscreen" : "Enter fullscreen"}
              title={full ? "Exit fullscreen" : "Enter fullscreen"}
              onClick={async () => {
                try {
                  if (full) await document.exitFullscreen();
                  else await panel.current!.requestFullscreen();
                } catch {
                  setCanExpand(false);
                }
              }}
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          )}
          <button
            type="button"
            aria-label="Close viewer"
            title="Close viewer"
            onClick={dismiss}
          >
            <X />
          </button>
        </div>
        <div className={styles.title}>
          <span>
            Edition 0{item.id === "Heritage" ? 1 : item.id === "Royal" ? 2 : 3}
          </span>
          <div>
            {first}
            {second && (
              <>
                {" "}
                <i>{second}</i>
              </>
            )}
          </div>
        </div>
        <div className={styles.stage}>
          <canvas
            ref={canvas}
            tabIndex={ready ? 0 : -1}
            aria-hidden={!ready}
            aria-label={
              item.name +
              " in 3D. Arrow keys rotate, plus and minus zoom, Home resets."
            }
            aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home"
          />
          {!ready && (
            <img src={asset(item.img)} alt={item.name + " edition artwork"} />
          )}
        </div>
        {ready && (
          <div className={styles.tools}>
            <button
              type="button"
              aria-label="Zoom in"
              title="Zoom in"
              onClick={() => studio.current?.key("+")}
            >
              <Plus />
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              title="Zoom out"
              onClick={() => studio.current?.key("-")}
            >
              <Minus />
            </button>
            <button
              type="button"
              aria-label="Reset camera"
              title="Reset camera"
              onClick={() => studio.current?.reset()}
            >
              <RotateCcw />
            </button>
          </div>
        )}
        <div role="status" className={styles.hints}>
          {ready ? (
            <>
              <span>
                <MoveHorizontal />
                Drag to rotate
              </span>
              <span>
                <Scan />
                <b>Scroll</b>
                <span className={styles.pinch}>Pinch</span> to zoom
              </span>
            </>
          ) : status === "loading" ? (
            <span className={styles.loading}>Loading 3D view</span>
          ) : (
            "3D unavailable. Showing edition artwork."
          )}
        </div>
      </div>
    </dialog>
  );
}
