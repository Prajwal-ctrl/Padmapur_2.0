"use client";

import { Fragment, useEffect, useRef, useState, type MouseEvent, type TouchEvent, type CSSProperties } from "react";
import {
  ArrowDown, ArrowUp, ArrowUpRight, ArrowRight, Menu, X, Map as MapIcon, Rotate3d, ZoomIn, AudioLines, Pause, Play,
} from "lucide-react";
import Lotus from "./components/Lotus";
import Inspect, { PhotoInspect } from "./components/Inspect";
import LotusLegend from "./components/LotusLegend";
import OpeningFilm from "./components/cinematic/OpeningFilm";
import PaperRiver, { Binding } from "./components/PaperRiver";
import AtelierStudio from "./components/AtelierStudio";
import { asset, editions, gift, inspectLabel, portraitStyle, type Edition } from "./lib/media";
import { pouchBack } from "./lib/packaging";
import { cinema, editionAnchor, visitEdition } from "./lib/cinema";
import type { StudioPaint } from "./lib/studioTrack";

const address = "namaste@padmapur.in";
const chapters = [
  ["#top", "Aai and I"], ["#film", "The sacred drop"],
  ["#legend", "Why Padmapur?"], ["#story", "The river in ink"], ["#editions", "Editions"],
  ["#craft", "Craftsmanship"], ["#home", "The keepsake"],
  ["#hospitality", "Gifting"], ["/cinematic-preview", "Full scroll film"],
];

function mail(topic: string) {
  return "mailto:" + address + "?subject=" + encodeURIComponent("Padmapur | " + topic);
}

function Contact() {
  const [message, status] = useState("Copy email");
  return (
    <div className="contact">
      <a href={mail("Namaste Padmapur")}>{address}</a>
      <button onClick={async () => {
        try {
          await navigator.clipboard.writeText(address);
          status("Copied");
        } catch { status("Select the address to copy"); }
      }} aria-live="polite">{message}</button>
    </div>
  );
}

function Brand() {
  return (
    <a href="#top" className="brand" aria-label="Padmapur Kumbha Jal home">
      <Lotus /><span className="word">Padmapur</span>
      <span className="imprint"><b lang="mr">पद्मपुर</b>Padmapur</span>
    </a>
  );
}

function Navigation() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) menu.current?.showModal(); }, [open]);
  function close() {
    menu.current?.close();
    trigger.current?.focus({preventScroll:true});
  }
  return (
    <header data-scene="top">
      <Brand />
      <nav aria-label="Primary">
        <a href="#legend">Our name</a>
        <a href="#story">The river</a>
        <a href="#editions">Editions</a>
        <a href="#hospitality">Gifting</a>
        <button ref={trigger} onClick={() => setOpen(true)}
          aria-label="Open menu" aria-expanded={open} aria-haspopup="dialog">
          <Menu />
        </button>
      </nav>
      {open && <dialog className="contents" ref={menu} aria-label="Explore Padmapur"
        onClose={() => setOpen(false)}
        onClick={e => {if (e.currentTarget === e.target) close();}}>
        <div>
          <button aria-label="Close menu" onClick={close}><X /></button>
          <p className="eyebrow">Padmapur Kumbha Jal</p>
          {chapters.map(([link,title]) => (
            <a key={link} href={link} onClick={close}>{title}<ArrowUpRight/></a>
          ))}
        </div>
      </dialog>}
    </header>
  );
}

// Each composition is a clean plate. Keep type, controls and edition data in HTML.
function ProductPlate({edition, shelf = false}: {edition: Edition; shelf?: boolean}) {
  const royal = edition.id === "Royal";
  const backdrop = shelf ? (royal ? "home" : "shelf-blank") : (royal ? "fold" : "fold-blank");
  return (
    <div className="set" style={{"--backdrop": "url(/atelier/"+backdrop+".webp)"} as CSSProperties} role="img" aria-label={edition.name + (shelf
        ? " on a teak shelf beside the framed memory of the river"
        : " surrounded by a folded drawing of the Nashik ghats")}>
      <img className="background" loading="lazy" src={"/atelier/"+backdrop+".webp"} alt="" draggable="false" />
      {!royal && <div className="cutout" data-design={edition.id}>
        <img src={asset(edition.img)} alt="" style={portraitStyle(edition)} draggable="false" />
      </div>}
      {!shelf && <div className="reflection" />}
    </div>
  );
}

function Overview({preview,index,onInspect}: {
  preview: Edition; index: number; onInspect: (button: HTMLButtonElement, edition: Edition)=>void;
}) {
  const start = useRef<[number, number] | null>(null);
  const previous = (index + editions.length - 1) % editions.length;
  const next = (index + 1) % editions.length;
  function swipe(e: TouchEvent) {
    if (!start.current) return;
    const t = e.changedTouches[0], x = t.clientX - start.current[0], y = t.clientY - start.current[1];
    start.current = null;
    if (Math.abs(x) > 44 && Math.abs(x) > 1.6 * Math.abs(y))
      visitEdition(x > 0 ? previous : next);
  }

  return (
    <section id={editionAnchor(index)} data-chapter="editions" data-product={index} data-edition={index} data-design={preview.id}
      aria-label={"The Nashik collection · "+preview.name}
      onKeyDown={e => {
        const gallery = (e.target as HTMLElement).closest(".select");
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" &&
            !(gallery && (e.key === "Home" || e.key === "End"))) return;
        e.preventDefault();
        const target = e.key === "Home" ? 0 : e.key === "End" ? editions.length - 1 :
          e.key === "ArrowLeft" ? previous : next;
        visitEdition(target,true);
      }}>
      <div className="reel">
        <div className="collection screen paper">
          <div className="product" onTouchStart={e => {
            const t=e.touches[0];
            start.current = e.touches.length === 1 ? [t.clientX,t.clientY] : null;
          }} onTouchCancel={()=>{start.current=null;}} onTouchEnd={swipe}>
            <ProductPlate edition={preview}/>
          </div>
          <Binding/>
          <div className="edition-title" aria-live="polite" aria-atomic="true">
            <p className="eyebrow">The Nashik collection · {preview.size}</p>
            <h2>{preview.name}</h2>
            <p className="description">{preview.copy}</p>
            <p className="margin-note">
              <span lang="mr">{preview.note}</span>
              <span>{preview.translation}</span>
            </p>
          </div>
          <div className="annotation">
            <svg viewBox="0 0 180 100" preserveAspectRatio="none" fill="none" aria-hidden="true">
              <path pathLength="1" vectorEffect="non-scaling-stroke"
                d="M1 99 C60 95 66 83 85 51 S125 2 179 3" />
            </svg>
            <span><small>{preview.size} · </small>{preview.detail}</span>
          </div>
          <div className="selection" style={{"--marker":(index+.5)*100/editions.length+"%"} as CSSProperties}>
            <div className="select" role="group" aria-label="Choose an edition">
              {editions.map((e,i)=><button key={e.id} aria-pressed={index===i}
                title={e.name} data-design={e.id} tabIndex={index===i ? 0 : -1} onClick={event=>visitEdition(i,event.detail===0)}>
                <span className="miniature" aria-hidden="true">
                  <img src={asset(e.img)} alt="" loading="lazy" draggable="false"
                    style={portraitStyle(e)} />
                </span>
                <span>{e.name}</span>
              </button>)}
            </div>
            <div className="reading-line" aria-hidden="true" />
            <div className="edition-caption">
              <span className="number">{String(index+1).padStart(2,"0")} / {String(editions.length).padStart(2,"0")}</span>
              <span>{preview.name}</span>
            </div>
          </div>
          <div className="collection-actions">
            <a href="#story"><MapIcon/>Return to the drawing</a>
            <button className="line" aria-haspopup="dialog" onClick={e=>onInspect(e.currentTarget,preview)}>{inspectLabel(preview)} {preview.model ? <Rotate3d/> : <ZoomIn/>}</button>
            <a href={mail(preview.name+" edition enquiry")}>Enquire <ArrowUpRight/></a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Page() {
  const [index, setIndex] = useState(editions.length-1);
  const active = editions[index];
  const [inspecting, setInspecting] = useState<Edition | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const sound = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [soundError, setSoundError] = useState(false);
  const studios = useRef(new Map<string,StudioPaint>());
  useEffect(() => cinema(setIndex,studios.current), []);

  // Warm only the stills used when changing editions, well after the opening film.
  useEffect(() => {
    const collection = document.getElementById("editions");
    if (!collection || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      for (const src of ["/atelier/fold-blank.webp", "/atelier/fold.webp",
                         ...editions.slice(0,2).map(edition => asset(edition.img))]) {
        const image = new Image();
        image.src = src;
        void image.decode().catch(() => {});
      }
    }, { rootMargin: "100% 0px" });
    observer.observe(collection);
    return () => observer.disconnect();
  }, []);

  function open(button: HTMLButtonElement, item = active) {
    trigger.current = button;
    setInspecting(item);
  }
  function inspectSelected(e: MouseEvent<HTMLButtonElement>) {open(e.currentTarget);}
  function toggleSound() {
    const clip = sound.current;
    if (!clip) return;
    if (clip.paused) {
      setSoundError(false);
      void clip.play().catch(() => setSoundError(true));
    } else clip.pause();
  }
  return (
    <>
      <a className="skip" href="#editions">Skip to collection</a>
      <Navigation />
      <main className="journey">
        <svg className="cuts" width="0" height="0" aria-hidden="true">
          <defs>
            <clipPath id="cutPouchBack" clipPathUnits="objectBoundingBox">
              <path d={pouchBack.outline} transform={pouchBack.transform} />
            </clipPath>
            {editions.map(e => (
              <clipPath key={e.id} id={"cut"+e.id} clipPathUnits="objectBoundingBox">
                <path d={e.outline} transform={e.model === null ? e.transform : undefined} />
              </clipPath>
            ))}
          </defs>
        </svg>
        <section id="top" aria-labelledby="opening-title">
          <div className="reel">
            <div className="opening screen">
              <img className="river-photo" src="/atelier/river.webp" fetchPriority="high"
                alt="A mother and daughter looking across the Godavari towards the ghats" />
              <div className="lead">
                <p className="eyebrow">Nashik &nbsp; / &nbsp; Simhastha 2027</p>
                <h1 id="opening-title">Aai and I,<br/>by the river.</h1>
                <p>The journey of a sacred drop.</p>
              </div>
              <div className="start">
                <audio ref={sound} src="/atelier/river.mp3" preload="none"
                  onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
                  onEnded={() => setPlaying(false)} />
                <button onClick={toggleSound} aria-pressed={playing} aria-label="River soundscape">
                  {playing ? <Pause/> : <AudioLines/>}
                  {soundError ? "Retry sound" : playing ? "Sound on" : "Sound off"}
                </button>
                <a href="#film"><ArrowDown/>Scroll to follow</a>
              </div>
            </div>
          </div>
        </section>
        <OpeningFilm>
          <button onClick={toggleSound} aria-pressed={playing}>
            {playing ? <Pause/> : <Play/>}
            {soundError ? "Retry sound" : playing ? "Pause sound" : "Listen to the river"}
            <span aria-hidden="true">0:12</span>
          </button>
        </OpeningFilm>

        <LotusLegend />
        <PaperRiver />

        {editions.map((edition,i)=>(
          <Fragment key={edition.id}>
            <Overview preview={edition} index={i} onInspect={open}/>
            <AtelierStudio edition={edition} productIndex={i} studios={studios.current}
              onInspect={button=>open(button,edition)} onContinue={destination=>{
                setIndex(i);
                const target = document.getElementById(destination)!;
                target.scrollIntoView({behavior:"instant"});
                target.focus({preventScroll:true});
              }}/>
          </Fragment>
        ))}

        <section id="home" tabIndex={-1} aria-label="The keepsake">
          <div className="reel">
            <div className="memory screen">
              <ProductPlate edition={active} shelf />
              <div className="closing">
                <p className="eyebrow">{active.name}</p>
                <h2>Some things we <br/>bring home.<span>Some things <br/>bring us back.</span></h2>
                <div>
                  <button className="line" aria-haspopup="dialog" onClick={inspectSelected}>{inspectLabel(active)} <ArrowRight/></button>
                  <a href="#hospitality">Ask about gifting</a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="hospitality" tabIndex={-1} data-tone="dark">
          <div className="reel">
            <div className="gifts">
              <figure>
                <div className="case">
                  <img loading="lazy" src={asset(gift)} alt="Concept for a burgundy Padmapur box with a blank message card"/>
                  <div className="insert" data-design={active.id}><img key={active.id} loading="lazy" src={asset(active.img)}
                    alt={active.name} style={portraitStyle(active)}/></div>
                </div>
                <figcaption>Packaging concept · {active.name}</figcaption>
              </figure>
              <div className="invitation">
                <p className="eyebrow">Gifting &nbsp; / &nbsp; {active.name}</p>
                <h2>Give a little<br/>of Nashik.</h2>
                <p>{active.copy}</p>
                <p>{active.model ? "Ask about the 250 ml keepsake, the 500 ml welcome bottle or a Sangrah presentation box."
                  : `Ask about the ${active.size} ${active.name} and presentation options.`} Sizes and finishes are confirmed by enquiry.</p>
                <div className="actions">
                  <a className="line" href={mail("Personal gifting enquiry — "+active.name)}>Personal gifting <ArrowUpRight/></a>
                  <a href={mail("Hospitality enquiry — "+active.name)}>Hospitality <ArrowUpRight/></a>
                  <a href={mail("Corporate or bulk gifting — "+active.name)}>Corporate &amp; bulk <ArrowUpRight/></a>
                </div>
                <Contact/>
                <p className="note">The scenes and bottle designs are artistic impressions.</p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer>
        <Brand/>
        <a href="https://simhasthamahakumbh.maharashtra.gov.in/" target="_blank" rel="noreferrer">Explore Simhastha <ArrowUpRight/></a>
        <a href="/cinematic-preview">Full scroll film</a>
        <a href="#top">Back to top <ArrowUp/></a>
      </footer>
      {inspecting && (inspecting.model === null
        ? <PhotoInspect item={inspecting} trigger={trigger} close={()=>setInspecting(null)}/>
        : <Inspect item={inspecting} trigger={trigger} close={()=>setInspecting(null)}/> )}
    </>
  );
}
