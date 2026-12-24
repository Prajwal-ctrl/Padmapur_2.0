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
import { asset, portraitStyle } from "../lib/media";
import type { PhotoEdition } from "../lib/packaging";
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
    if (event.target instanceof Element && event.target.closest("[data-photo-scroll]")) return;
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

type ViewerProps = { trigger: React.RefObject<HTMLButtonElement>; close: () => void };

export function PhotoInspect({ item, trigger, close }: ViewerProps & { item: PhotoEdition }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [back, setBack] = useState(false);
  useLayoutEffect(() => lockPage(dialog.current!, trigger.current), [trigger]);
  useLayoutEffect(() => {
    const box = frame.current!;
    box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2;
    box.scrollTop = (box.scrollHeight - box.clientHeight) / 2;
  }, [zoom, back]);

  function change(amount: number) {
    setZoom(z => Math.max(1, Math.min(3, z + amount)));
  }

  return (
    <dialog className={styles.dialog} ref={dialog} aria-label={"Inspect " + item.name}
      onCancel={e => { e.preventDefault(); close(); }}
      onKeyDown={e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === "+" || e.key === "=") change(.5);
        else if (e.key === "-") change(-.5);
        else if (e.key === "0") setZoom(1);
        else return;
        e.preventDefault();
      }}>
      <div className={styles.photoPanel}>
        <div className={styles.photoBar}>
          <h2>{item.name} <small>· {item.size}</small></h2>
          <button aria-label="Close viewer" onClick={close}><X/></button>
        </div>
        <div className={styles.photoFrame} ref={frame} data-photo-scroll="" tabIndex={0}
          aria-label="Design detail. Use plus or minus to zoom and scroll to explore.">
          <img src={asset(item.img)} alt={item.name + (back ? " back" : " front")}
            draggable="false" style={{...portraitStyle(item,back),
              height:`min(${zoom * 100}cqh, ${zoom * (item.id === "Pouch" ? 150 : 185)}cqw)`}}/>
        </div>
        <div className={styles.photoBar}>
          {item.id === "Pouch" && <button onClick={() => setBack(!back)}>{back ? "Show front" : "Show back"}</button>}
          <button aria-label="Zoom out" disabled={zoom === 1} onClick={() => change(-.5)}><Minus/></button>
          <button aria-label="Reset zoom" onClick={() => setZoom(1)}>{zoom * 100}%</button>
          <button aria-label="Zoom in" disabled={zoom === 3} onClick={() => change(.5)}><Plus/></button>
        </div>
      </div>
    </dialog>
  );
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
