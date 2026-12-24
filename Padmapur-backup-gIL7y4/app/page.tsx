"use client";
import { useState, useEffect, lazy, Suspense, useRef } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  ArrowRight,
  ArrowUp,
  Menu,
  X,
  Rotate3d,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Lotus from "./components/Lotus";
import Ghat from "./components/GhatIllustration";
import { asset, frame, cinema } from "./lib/cinema";
const Inspect = lazy(() => import("./components/Inspect"));
const editions = [
  {
    name: "Heritage",
    id: "Heritage",
    img: "642",
    copy: "An ivory arch frames a watercolour of the ghats. The colours of the river soften at the edge of the paper.",
  },
  {
    name: "Royal Heritage",
    id: "Royal",
    img: "0a6",
    copy: "A golden lotus seals a band of burgundy. Below it, a fine line of gold traces the steps down to the Godavari.",
  },
  {
    name: "Modern Heirloom",
    id: "Modern",
    img: "951",
    copy: "A single golden skyline circles clear glass. Hold it to the light and the river appears between the lines.",
  },
];
const details = [
  [
    "Cap31",
    "The crown",
    "A small lotus on the seal echoes the petals around the gold crown.",
  ],
  [
    "foil",
    "The ghats",
    "Look closely. The temple spires appear twice, once above the steps and once in the water.",
  ],
  [
    "Foot31",
    "The crystal foot",
    "The last detail lies beneath the label, where the light gathers in each cut petal.",
  ],
];
const links = [
  ["story", "Our story"],
  ["craft", "Craftsmanship"],
  ["editions", "Collection"],
  ["hospitality", "Gifting"],
];
function mail(topic: string) {
  return (
    "mailto:namaste@padmapur.in?subject=" +
    encodeURIComponent("Padmapur | " + topic)
  );
}
function Brand() {
  return (
    <a href="#top" className="brand">
      <Lotus />
      <span>
        PADMAPUR<small>KUMBHA JAL</small>
      </span>
    </a>
  );
}
export default function Page() {
  const [edition, choose] = useState(1),
    [open, menu] = useState(false),
    [inspect, show] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null),
    active = editions[edition];
  useEffect(cinema, []);
  useEffect(() => {
    if (open) document.querySelector<HTMLAnchorElement>("#nav a")?.focus();
  }, [open]);
  return (
    <>
      <a className="skip" href="#editions">
        Skip to collection
      </a>
      <header
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            menu(false);
            toggle.current?.focus();
          }
        }}
      >
        <Brand />
        <nav id="nav" className={open ? "shown" : ""}>
          {links.map(([id, label]) => (
            <a key={id} href={"#" + id} onClick={() => menu(false)}>
              {label}
            </a>
          ))}
        </nav>
        <a
          className="enquire"
          href={mail("Hospitality enquiry")}
          onClick={() => menu(false)}
        >
          Enquire <ArrowUpRight />
        </a>
        <button
          className="toggle"
          aria-label="Toggle navigation"
          aria-controls="nav"
          aria-expanded={open}
          ref={toggle}
          onClick={() => menu(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </header>
      <main>
        <section id="top">
          <picture>
            <source media="(max-width:760px)" srcSet={asset("phone.webp")} />
            <img
              className="dusk"
              src={asset("dusk.webp")}
              alt="Royal Heritage by the Godavari at dusk"
              fetchPriority="high"
            />
          </picture>
          <div className="water" aria-hidden="true" />
          <div className="heroCopy">
            <div className="kicker">Nashik Simhastha 2027</div>
            <h1>
              A Sacred Moment,
              <br />
              <em>Preserved Forever.</em>
            </h1>
            <p>
              Padmapur Kumbha Jal <span>·</span>{" "}
              <span lang="hi">पद्मपुर कुंभ जल</span>
            </p>
            <a className="line" href="#editions">
              Discover the collection <ArrowRight />
            </a>
          </div>
          <a className="scroll" href="#story">
            <ArrowDown />
            Scroll to explore
          </a>
          <div className="signature">
            01 <i /> 08
          </div>
        </section>
        <section id="story">
          <img
            className="cover"
            loading="lazy"
            src={asset("origin.webp")}
            alt="Temple steps descending to the river at sunrise"
          />
          <div className="mist" />
          <div className="copy">
            <div className="kicker">02 / The origin</div>
            <h2>
              Some places
              <br />
              stay with you, <em>long after you leave.</em>
            </h2>
            <p>
              At Nashik, the first light touches the stone steps before it
              reaches the Godavari. Padmapur carries that morning home.
            </p>
            <a
              className="line"
              id="ghat"
              target="_blank"
              rel="noreferrer"
              href="https://simhasthamahakumbh.maharashtra.gov.in/"
            >
              Explore Simhastha <ArrowUpRight />
            </a>
          </div>
        </section>
        <section id="lotus">
          <div className="stage">
            <img
              id="bloom"
              loading="lazy"
              src={asset("bloom20.webp")}
              alt="A lotus opens on the water"
            />
            <img
              className="heel"
              loading="lazy"
              src={asset("Foot31.webp")}
              alt="The flower repeated in the crystal base"
            />
            <div className="copy">
              <div className="kicker">03 / The sacred lotus</div>
              <h2>
                From the river
                <br />
                <em>into crystal.</em>
              </h2>
              <p>
                A flower opens on the water. Its outline returns in the foot of
                the bottle.
              </p>
            </div>
          </div>
        </section>
        <section id="bottle">
          <div className="stage">
            <img
              id="turn"
              loading="lazy"
              src={frame(40)}
              alt="Royal Heritage turning into the light"
            />
            <div className="copy">
              <div className="kicker">04 / The revelation</div>
              <h2>
                Royal
                <br />
                <em>Heritage.</em>
              </h2>
              <a className="line" href="#craft">
                Look closer <ArrowDown />
              </a>
            </div>
          </div>
        </section>
        <section id="craft" data-step="0">
          <div className="stage">
            {details.map(([src, title, copy], i) => (
              <article key={title}>
                <img loading="lazy" src={asset(src + ".webp")} alt={title} />
                <div className="copy">
                  <div className="kicker">05 / Craftsmanship · 0{i + 1}</div>
                  <h2>{title}</h2>
                  <p>{copy}</p>
                  <a className="line" href="#editions">
                    Collection <ArrowDown />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section id="editions" data-edition={edition}>
          <div className="product">
            <img
              key={active.id}
              loading="lazy"
              src={asset(active.img + ".webp")}
              alt={active.name + " bottle design"}
            />
            <button
              aria-label="Previous edition"
              onClick={() => choose((edition + 2) % 3)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="Next edition"
              onClick={() => choose((edition + 1) % 3)}
            >
              <ChevronRight />
            </button>
          </div>
          <div className="copy">
            <div className="kicker">06 / The collection</div>
            <h2 aria-live="polite">{active.name}</h2>
            <div className="select">
              {editions.map((e, i) => (
                <button
                  key={e.id}
                  aria-pressed={edition === i}
                  onClick={() => choose(i)}
                >
                  {e.name}
                </button>
              ))}
            </div>
            <p>{active.copy}</p>
            <button className="line" onClick={() => show(true)}>
              Inspect in 360° <Rotate3d />
            </button>
            <p className="sizes">
              Design shown at 500 ml. Ask about the 250 ml keepsake or 500 ml
              welcome bottle. Sizes and finishes are confirmed by enquiry.
            </p>
            <a className="line" href={mail(active.name + " edition enquiry")}>
              Enquire about this edition <ArrowUpRight />
            </a>
          </div>
          {inspect && (
            <Suspense fallback={<p role="status">Preparing 3D…</p>}>
              <Inspect id={active.id} close={() => show(false)} />
            </Suspense>
          )}
        </section>
        <section id="home">
          <img
            className="cover"
            loading="lazy"
            src={asset("home.webp")}
            alt="Royal Heritage on a teak shelf beside books in the afternoon light"
          />
          <div className="copy">
            <div className="kicker">07 / The keepsake</div>
            <h2>
              Some memories deserve <em>a place in your home.</em>
            </h2>
            <a className="line" href="#hospitality">
              Explore gifting <ArrowDown />
            </a>
          </div>
        </section>
        <section id="hospitality">
          <Ghat />
          <div className="copy">
            <Lotus />
            <div className="kicker">08 / The invitation</div>
            <h2>
              Give a little <em>of Nashik.</em>
            </h2>
            <p>
              For a guest’s arrival, a civic welcome or a delegation. Ask about
              the Sangrah presentation box and personal gifting.
            </p>
            <div className="actions">
              <a
                className="line"
                href={mail(active.name + " pre-order enquiry")}
              >
                Enquire · {active.name} <ArrowUpRight />
              </a>
              <a
                className="line"
                href={mail("Gifting enquiry — " + active.name)}
              >
                Plan a gift <ArrowUpRight />
              </a>
            </div>
          </div>
        </section>
      </main>
      <footer>
        <Brand />
        <a href={mail("Namaste Padmapur")}>namaste@padmapur.in</a>
        <a href="#top">
          Back to top <ArrowUp />
        </a>
      </footer>
    </>
  );
}
