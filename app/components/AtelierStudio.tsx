"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, Minus, Plus, Sun } from "lucide-react";
import css from "./AtelierStudio.module.css";
import { asset, editions, inspectLabel, portraitStyle, type Edition } from "../lib/media";
import { editionAnchor, visitEdition } from "../lib/cinema";
import { plateKey, studioTrack, visitDetail, type StudioPaint } from "../lib/studioTrack";
import { craftsmanship } from "../lib/craftsmanship";

function LightStudy() {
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
      <div className={css.angles}>
          <button aria-label="Decrease light angle" disabled={angle === -60} onClick={() => move(angle - 10)}><Minus /></button>
          <span aria-hidden="true">{angle}°</span>
          <button aria-label="Increase light angle" disabled={angle === 60} onClick={() => move(angle + 10)}><Plus /></button>
      </div>
    </>
  );
}

type Props = {
  edition: Edition;
  onInspect: (button: HTMLButtonElement) => void;
  productIndex: number;
  onContinue: (destination:"home" | "hospitality") => void;
  studios: Map<string, StudioPaint>;
};

export default function AtelierStudio(props: Props) {
  const { edition } = props;
  const views = craftsmanship[edition.id];
  return (
    <section id={editionAnchor(props.productIndex,"craft")} data-chapter="craft" data-product={props.productIndex}
      tabIndex={-1} className={css.studio} data-tone="dark" data-edition={edition.id}
      style={{"--moves":views.length-1} as CSSProperties} aria-label={edition.name + " craftsmanship"}>
      <div className="reel">
        <Details key={edition.id} {...props} />
      </div>
    </section>
  );
}

function Details({ edition, onInspect, productIndex, onContinue, studios }: Props) {
  const next = editions[productIndex+1];
  function shortcut(e: MouseEvent<HTMLAnchorElement>, destination: "home" | "hospitality") {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onContinue(destination);
  }
  const [index, setIndex] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const views = craftsmanship[edition.id];
  const view = views[index];
  const plates = views.filter((v,i)=>views.findIndex(x=>plateKey(x)===plateKey(v))===i);
  const royal = edition.id === "Royal";
  useLayoutEffect(()=>{
    const el = stage.current!;
    const track = el.closest("section")!;
    const paint = studioTrack(el,edition,setIndex);
    studios.set(track.id,paint);
    paint(track.getBoundingClientRect(),!!track.closest("[data-motion]"));
    // Adjacent prints only. Shared portraits need a single decode.
    const observer = new IntersectionObserver(([entry])=>{
      if (!entry.isIntersecting) return;
      observer.disconnect();
      for(const img of Array.from(el.querySelectorAll("img")).slice(0,2)){
        img.loading = "eager";
        void img.decode().catch(()=>{});
      }
    },{rootMargin:"90% 0px"});
    observer.observe(track);
    return ()=>{ observer.disconnect(); studios.delete(track.id); };
  },[edition,studios]);

  function visit(i: number, keyboard = false) {
    visitDetail(stage.current!.closest("section")!,i,views.length,
      keyboard || matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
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
    visit(next,true);
    event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus({ preventScroll: true });
  }

  return (
    <div className={css.stage} data-studio="" ref={stage}>
      <div className={css.view} role="group" aria-label={view.label} data-frame={index}>
        {plates.map((plate,i)=>{
          const selected = plateKey(plate) === plateKey(view);
          const print: CSSProperties = royal ? {} : portraitStyle(edition,plate.back);
          return <div key={plateKey(plate)} data-panel={plateKey(plate)} className={css.panel}
            data-art={royal ? plate.label : "portrait"} aria-hidden={!selected}>
            <div className={css.print} data-print="" style={{clipPath:print.clipPath}}>
              <img src={plate.src} alt={selected ? view.alt : ""} draggable="false"
                loading={i>1 && index>=i-1 ? "eager" : "lazy"}
                style={{...print,clipPath:undefined}}
                onError={e=>{
                  const img=e.currentTarget;
                  if (!royal && img.getAttribute("src") !== asset(edition.img)) img.src=asset(edition.img);
                }}/>
              <div className={css.light}/>
            </div>
          </div>;
        })}
        <div className={css.words} data-full={view.full || undefined} aria-live="polite" aria-atomic="true">
          <p className={css.caption}>{edition.name} &nbsp; / &nbsp; {view.label}</p>
          <h2>{view.title ?? edition.name}</h2>
          {view.full && <div className={css.actions}>
            <button onClick={e=>onInspect(e.currentTarget)} aria-haspopup="dialog">
              {inspectLabel(edition)} <ArrowRight/>
            </button>
            <a href="#hospitality" onClick={e=>shortcut(e,"hospitality")}>Ask about gifting</a>
          </div>}
          {view.dial && <p className={css.instruction}>Move the light across the lotus.</p>}
        </div>
        {view.dial && <LightStudy/>}
      </div>
      <div className={css.hint}>
        <span>{String(index+1).padStart(2,"0")} / {String(views.length).padStart(2,"0")}</span>
        {view.full ? next ? "Next · "+next.name : "Scroll to At home" : "Scroll to discover"}
      </div>
      <div className={css.tools}>
        <a href={"#"+editionAnchor(productIndex)} onClick={e=>{
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          visitEdition(productIndex,true);
        }}><ArrowLeft/> Editions</a>
        <div className={css.rail} data-rail="" role="group" aria-label={edition.name+" details"}>
          {views.map(({label},i)=><button key={label} aria-pressed={index===i}
            onClick={()=>visit(i)} onKeyDown={e=>navigate(e,i)}>{label}</button>)}
        </div>
        <a href="#home" onClick={e=>shortcut(e,"home")}>At home <ArrowRight/></a>
      </div>
    </div>
  );
}
