"use client";

import { useEffect, useRef, useState, type MouseEvent, type TouchEvent, type CSSProperties } from "react";
import {
  ArrowDown, ArrowUp, ArrowUpRight, ArrowRight, ChevronLeft,
  ChevronRight, Menu, X, Map, Rotate3d, AudioLines, Pause, Play,
} from "lucide-react";
import Lotus from "./components/Lotus";
import Inspect from "./components/Inspect";
import LotusLegend from "./components/LotusLegend";
import OpeningFilm from "./components/cinematic/OpeningFilm";
import PaperRiver, { Binding } from "./components/PaperRiver";
import AtelierStudio from "./components/AtelierStudio";
import { asset, editions, gift, type Edition } from "./lib/media";
import { cinema } from "./lib/cinema";

const editionKey = "padmapur.edition";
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
    <div key={backdrop} className="set" style={{"--backdrop": "url(/atelier/"+backdrop+".webp)"} as CSSProperties} role="img" aria-label={edition.name + (shelf
        ? " on a teak shelf beside the framed memory of the river"
        : " surrounded by a folded drawing of the Nashik ghats")}>
      <img className="background" loading="lazy" src={"/atelier/"+backdrop+".webp"} alt="" draggable="false" />
      {!royal && <div key={edition.id} className="cutout">
        <img src={asset(edition.img)} alt="" style={{clipPath:"url(#cut"+edition.id+")"}} draggable="false" />
      </div>}
    </div>
  );
}

export default function Page() {
  const [index, setIndex] = useState(1);
  const active = editions[index];
  const [inspecting, setInspecting] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const start = useRef<[number, number] | null>(null);
  const sound = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [soundError, setSoundError] = useState(false);
  // Restore the selection after a round trip through the separate full-film route.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(editionKey);
      const match = editions.findIndex(edition => edition.id === saved);
      if (match >= 0) setIndex(match);
    } catch { /* Private browsing can disable storage. */ }
  }, []);

  function choose(next: number) {
    setIndex(next);
    try {
      sessionStorage.setItem(editionKey, editions[next].id);
    } catch { /* In-page selection stays available without storage. */ }
  }

  useEffect(cinema, []);

  // Warm only the stills used when changing editions, well after the opening film.
  useEffect(() => {
    const collection = document.getElementById("editions");
    if (!collection || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      for (const src of ["/atelier/fold-blank.webp", "/atelier/fold.webp",
                         ...editions.map(edition => asset(edition.img))]) {
        const image = new Image();
        image.src = src;
        void image.decode().catch(() => {});
      }
    }, { rootMargin: "100% 0px" });
    observer.observe(collection);
    return () => observer.disconnect();
  }, []);

  function open(button: HTMLButtonElement) {
    trigger.current = button;
    setInspecting(true);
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
  function swipe(e: TouchEvent) {
    if (!start.current) return;
    const t = e.changedTouches[0], x = t.clientX - start.current[0], y = t.clientY - start.current[1];
    start.current = null;
    if (Math.abs(x) > 44 && Math.abs(x) > 1.6 * Math.abs(y))
      choose((index + (x > 0 ? 2 : 1)) % 3);
  }

  return (
    <>
      <a className="skip" href="#editions">Skip to collection</a>
      <Navigation />
      <main className="journey">
        <svg className="cuts" width="0" height="0" aria-hidden="true">
          <defs>{editions.map(e => (
            <clipPath key={e.id} id={"cut"+e.id} clipPathUnits="objectBoundingBox">
              <path d={e.outline} />
            </clipPath>
          ))}</defs>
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

        <section id="editions" data-edition={index}
          aria-label="The Nashik collection"
          onKeyDown={e => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            e.preventDefault();
            const next = (index + (e.key === "ArrowLeft" ? 2 : 1)) % 3;
            choose(next);
            if ((e.target as HTMLElement).closest(".select"))
              e.currentTarget.querySelectorAll<HTMLButtonElement>(".select button")[next]?.focus({preventScroll:true});
          }}>
          <div className="reel">
            <div className="collection screen paper">
              <div className="product" onTouchStart={e => {
                const t=e.touches[0];
                start.current = e.touches.length === 1 ? [t.clientX,t.clientY] : null;
              }} onTouchCancel={()=>{start.current=null;}} onTouchEnd={swipe}>
                <ProductPlate edition={active}/>
              </div>
              <Binding/>
              <div className="edition-title" aria-live="polite" aria-atomic="true">
                <p className="eyebrow">The Nashik collection</p>
                <h2>{active.name}</h2>
                <p className="description">{active.copy}</p>
                <p className="margin-note" key={active.id}>
                  <span lang="mr">{active.note}</span>
                  <span>{active.translation}</span>
                </p>
              </div>
              <div className="annotation" key={active.id}>
                <svg viewBox="0 0 180 100" preserveAspectRatio="none" fill="none" aria-hidden="true">
                  <path pathLength="1" vectorEffect="non-scaling-stroke"
                    d="M1 99 C60 95 66 83 85 51 S125 2 179 3" />
                </svg>
                <span>{active.detail}</span>
              </div>
              <div className="selection">
                <div className="select" role="group" aria-label="Bottle edition">
                  {editions.map((e,i)=><button key={e.id} aria-pressed={index===i}
                    onClick={()=>choose(i)}>
                    <span className="miniature" aria-hidden="true">
                      <img src={asset(e.img)} alt="" loading="lazy" draggable="false"
                        style={{clipPath:"url(#cut"+e.id+")"}} />
                    </span>
                    <span>{e.name}</span>
                  </button>)}
                </div>
              </div>
              <button className="prev" aria-label="Previous edition" onClick={()=>choose((index+2)%3)}><ChevronLeft/></button>
              <button className="next" aria-label="Next edition" onClick={()=>choose((index+1)%3)}><ChevronRight/></button>
              <div className="collection-actions">
                <a href="#story"><Map/>Return to the drawing</a>
                <button className="line" aria-haspopup="dialog" onClick={inspectSelected}>Inspect in 360° <Rotate3d/></button>
                <a href={mail(active.name+" edition enquiry")}>Enquire <ArrowUpRight/></a>
              </div>
            </div>
          </div>
        </section>

        <AtelierStudio edition={active} onInspect={open}/>

        <section id="home" aria-label="The keepsake">
          <div className="reel">
            <div className="memory screen">
              <ProductPlate edition={active} shelf />
              <div className="closing">
                <p className="eyebrow">{active.name}</p>
                <h2>Some things we <br/>bring home.<span>Some things <br/>bring us back.</span></h2>
                <div>
                  <button className="line" aria-haspopup="dialog" onClick={inspectSelected}>Inspect in 360° <ArrowRight/></button>
                  <a href="#hospitality">Ask about gifting</a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="hospitality" data-tone="dark">
          <div className="reel">
            <div className="gifts">
              <figure>
                <div className="case">
                  <img loading="lazy" src={asset(gift)} alt="Concept for a burgundy Padmapur box with a blank message card"/>
                  <div className="insert"><img key={active.id} loading="lazy" src={asset(active.img)}
                    alt={active.name} style={{clipPath:"url(#cut"+active.id+")"}}/></div>
                </div>
                <figcaption>Packaging concept · {active.name}</figcaption>
              </figure>
              <div className="invitation">
                <p className="eyebrow">Gifting &nbsp; / &nbsp; {active.name}</p>
                <h2>Give a little<br/>of Nashik.</h2>
                <p>{active.copy}</p>
                <p>Ask about the 250 ml keepsake, the 500 ml welcome bottle or a Sangrah presentation box. Sizes and finishes are confirmed by enquiry.</p>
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
      {inspecting && <Inspect item={active} trigger={trigger} close={()=>setInspecting(false)}/>}
    </>
  );
}
