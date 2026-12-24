"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, Sun } from "lucide-react";
import css from "./AtelierStudio.module.css";
import { asset, type Edition } from "../lib/media";
import { craftsmanship } from "../lib/craftsmanship";

function LightStudy({ name, src, alt }: { name: string; src: string; alt: string }) {
  const [angle, setAngle] = useState(30);
  const radians = angle * Math.PI / 180;
  const move = (degrees: number) => setAngle(Math.min(60, Math.max(-60, Math.round(degrees))));
  function aim(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    move(Math.atan2(box.top + box.height / 2 - event.clientY, event.clientX - box.left) * 180 / Math.PI);
  }

  return (
    <>
      <div className={css.medal}>
        <img src={src} alt={alt} loading="lazy" />
        <div className={css.sheen} style={{ transform: "rotate(" + -angle + "deg)" }} />
        <div
          role="slider"
          className={css.dial}
          aria-label="Angle of light over the lotus seal"
          aria-valuemin={-60}
          aria-valuemax={60}
          aria-valuenow={angle}
          aria-valuetext={angle + " degrees"}
          aria-orientation="vertical"
          tabIndex={0}
          onKeyDown={(event) => {
            switch (event.key) {
              case "ArrowRight": case "ArrowUp": move(angle + 5); break;
              case "ArrowLeft": case "ArrowDown": move(angle - 5); break;
              case "Home": move(-60); break;
              case "End": move(60); break;
              default: return;
            }
            event.preventDefault();
          }}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            aim(event);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) aim(event);
          }}
        >
          <svg viewBox="0 -120 130 240" aria-hidden="true">
            <path d="M50 -86.6 A100 100 0 0 1 50 86.6" />
            {Array.from({ length: 41 }, (_, i) => (
              <path key={i} transform={"rotate(" + (i * 3 - 60) + ")"} d={i % 5 ? "M103 0h2" : "M103 0h6"} />
            ))}
          </svg>
          <span style={{ left: 100 * Math.cos(radians) / 1.3 + "%", top: 50 - 100 * Math.sin(radians) / 2.4 + "%" }}>
            <Sun aria-hidden="true" />
          </span>
        </div>
      </div>
      <div className={css.words}>
        <p className={css.caption}>{name}</p>
        <h2>The seal</h2>
        <p>Move the light across the lotus.</p>
        <div className={css.angles}>
          <button aria-label="Decrease light angle" disabled={angle === -60} onClick={() => move(angle - 10)}><ArrowLeft /></button>
          <span aria-hidden="true">{angle}°</span>
          <button aria-label="Increase light angle" disabled={angle === 60} onClick={() => move(angle + 10)}><ArrowRight /></button>
        </div>
      </div>
    </>
  );
}

type Props = { edition: Edition; onInspect: (button: HTMLButtonElement) => void };

export default function AtelierStudio(props: Props) {
  const { edition } = props;
  // The navigation tracks this section by DOM reference. Reset only the inner controls.
  return (
    <section id="craft" className={css.studio} data-tone="dark" data-edition={edition.id}
      aria-label={edition.name + " craftsmanship"}>
      <div className="reel">
        <div className={css.stage}>
            <Details key={edition.id} {...props} />
        </div>
      </div>
    </section>
  );
}

function Details({ edition, onInspect }: Props) {
  const [index, setIndex] = useState(0);
  const detail = useRef<HTMLDivElement>(null);
  const views = craftsmanship[edition.id];
  const view = views[index];
  const [first, second] = edition.name.split(" ");
  const crop = edition.id !== "Royal";

  function navigate(event: KeyboardEvent<HTMLButtonElement>, current: number) {
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = (current + views.length - 1) % views.length; break;
      case "ArrowRight": next = (current + 1) % views.length; break;
      case "Home": next = 0; break;
      case "End": next = views.length - 1; break;
      default: return;
    }
    event.preventDefault();
    setIndex(next);
    event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus({ preventScroll: true });
  }

  return (
    <>
      <div className={css.view} ref={detail} role="group" aria-label={view.label} tabIndex={-1} data-frame={index}>
        {"dial" in view ? <LightStudy name={edition.name} src={view.src} alt={view.alt} /> : (
          <>
            <img key={view.src} className={crop ? css.crop : css.plate} loading="lazy" src={view.src}
              alt={view.alt} draggable="false"
              style={crop ? { clipPath: "url(#cut" + edition.id + ")" } : undefined}
              onError={event => {
                const img = event.currentTarget;
                if (crop && img.getAttribute("src") !== asset(edition.img)) img.src = asset(edition.img);
              }} />
            {"full" in view ? (
              <div key="portrait" className={css.portrait}>
                <h2><span>{first}</span>{second && <> <span>{second}</span></>}</h2>
                <p className={css.caption}>Nashik &nbsp; / &nbsp; Simhastha 2027</p>
                <button onClick={(e) => onInspect(e.currentTarget)} aria-haspopup="dialog">
                  Inspect in 360° <ArrowRight />
                </button>
              </div>
            ) : (
              <div key={view.label} className={css.words}>
                <p className={css.caption}>{edition.name} &nbsp; / &nbsp; {view.label}</p>
                <h2>{view.title}</h2>
                <button className={css.explore} onClick={() => {
                  setIndex(view.next);
                  detail.current?.focus({ preventScroll: true });
                }}>
                  <ArrowRight /> {view.action}
                </button>
              </div>
            )}
          </>
        )}
      </div>
      <div className={css.tools} role="group" aria-label={edition.name + " details"}>
        <a href="#editions"><ArrowLeft /> Editions</a>
        {views.map(({label}, i) => (
          <button key={label} aria-pressed={index === i} onClick={() => setIndex(i)}
            onKeyDown={event => navigate(event, i)}>{label}</button>
        ))}
        <a href="#home">At home <ArrowRight /></a>
      </div>
      {"full" in view && <a className={css.gifting} href="#hospitality">Ask about gifting</a>}
    </>
  );
}
