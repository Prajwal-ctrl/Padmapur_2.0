import { editions } from "./media";
import type { StudioPaint } from "./studioTrack";
export { asset } from "./media";

export function editionAnchor(index: number, chapter: "editions" | "craft" = "editions") {
  return index === 0 ? chapter : chapter + "-" + editions[index].id.toLowerCase();
}

// A thumbnail is a shortcut across whole chapters. Land on the print
// directly so distant shortcuts never flash through intervening studies.
export function visitEdition(index: number, focus = false) {
  const track = document.getElementById(editionAnchor(index))!;
  track.scrollIntoView({behavior:"instant"});
  if (focus) {
    track.inert = false;
    track.querySelector<HTMLButtonElement>(".select button[aria-pressed=true]")?.focus({preventScroll:true});
  }
}

function progress(t: number, start: number, end: number) {
  const p = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return p * p * (3 - 2 * p);
}

// A native scroll track per chapter. The stills overlap for one screen
// either side of the anchor, without moving the anchors or cloning controls.
export function cinema(onEdition: (index: number) => void, studios: Map<string, StudioPaint>) {
  const header = document.querySelector("header")!;
  const main = document.querySelector<HTMLElement>("main.journey")!;
  const scenes = Array.from(main.querySelectorAll<HTMLElement>(":scope > section, #film"));
  const reels = scenes.map(el => el.querySelector<HTMLElement>(".reel")!);
  const tale = document.querySelector<HTMLElement>(".tale")!;
  const plates = Array.from(tale.querySelectorAll("article"));
  const choices = Array.from(tale.querySelectorAll("button"));
  const book = scenes.findIndex(el => el.id === "legend");
  const products = scenes.map(scene => ({
    chapter: scene.dataset.chapter,
    index: Number(scene.dataset.product),
    gallery: scene.querySelector<HTMLElement>(".selection"),
  }));
  let lastProduct = -1;
  const media = matchMedia("(prefers-reduced-motion:no-preference) and (min-height:540px)");
  let raf = 0;
  let lastPage = -1;
  let previous: number[] = [];
  let geometry: { y: number; height: number; animated: boolean; index: number; fraction: number } | undefined;

  // If the decorative matte is late or unavailable, use the unmasked blend.
  const matte = new Image();
  matte.onload = () => main.setAttribute("data-wash", "");
  if (media.matches) matte.src = "/lotus/wash.webp";

  function pages(index: number) {
    if (lastPage === index) return;
    lastPage = index;
    const current = Math.round(index);
    plates.forEach((page, i) => {
      const lead = index - i;
      // The sky and landscape overlap. Never superimpose two voices.
      page.style.setProperty("--ink", String(progress(lead, -.8, -.16) * (1 - progress(lead, .12, .76))));
      page.style.setProperty("--words", String(progress(lead, -.47, -.14) * (1 - progress(lead, .14, .47))));
      page.style.setProperty("--travel", String(Math.max(-1, Math.min(1, lead))));
      if (i === current) choices[i].setAttribute("aria-current", "step");
      else choices[i].removeAttribute("aria-current");
    });
  }

  function paint() {
    raf = 0;
    const animated = media.matches;
    if (main.hasAttribute("data-motion") !== animated) {
      main.toggleAttribute("data-motion", animated);
      previous = [];
      lastPage = -1;
      if (animated && !matte.src) matte.src = "/lotus/wash.webp";
      if (!animated) reels.forEach(reel => {
        for (const attr of ["live", "away", "arriving", "leaving"]) reel.removeAttribute("data-" + attr);
      });
    }
    let rects = scenes.map(el => el.getBoundingClientRect());
    const height = rects[0].height;
    const cut = animated ? height * .5 : header.offsetHeight / 2;
    // Reproject the current chapter on a screen rotation or motion change.
    // The film controller handles its own long track while it is playing.
    if (geometry && (Math.abs(geometry.height - height) > 1 ||
        (geometry.animated !== animated && Math.abs(geometry.y - scrollY) < 2))) {
      const {index, fraction} = geometry;
      if (scenes[index].id !== "film" || geometry.animated !== animated) {
        const rect = rects[index];
        const top = scrollY + rect.top + fraction * rect.height;
        window.scrollTo({top, behavior: "instant"});
        rects = scenes.map(el => el.getBoundingClientRect());
      }
    }
    const index = rects.findIndex(rect => rect.bottom > 1);
    geometry = index < 0 ? undefined : {
      index, y: scrollY, height, animated, fraction: -rects[index].top / rects[index].height,
    };
    const live = rects.findIndex(rect => rect.bottom > cut);
    const scene = scenes[live];
    const name = scene?.dataset.chapter || scene?.id || "footer";
    if (header.dataset.scene !== name) {
      header.dataset.scene = name;
      header.dataset.tone = scene?.dataset.tone || (name === "film" || !scene ? "dark" : "light");
    }
    // Each overview and its own studio occupy consecutive native sections.
    // Only nearby studios need layout reads or camera updates.
    const visible = products[live];
    if (visible?.chapter && lastProduct !== visible.index) {
      lastProduct = visible.index;
      onEdition(lastProduct);
    }
    products.forEach(({chapter,index,gallery},i)=>{
      if (!chapter) return;
      const rect = rects[i];
      const hidden = animated && live !== i;
      if (scenes[i].inert !== hidden) scenes[i].inert = hidden;
      if (rect.top > height * 1.4 || rect.bottom < -height * .4) return;
      if (chapter === "craft") studios.get(scenes[i].id)?.(rect,animated);
      if (gallery) {
        const fraction = Math.max(0,Math.min(1,-rect.top/Math.max(1,rect.height-height)));
        gallery.style.setProperty("--distance", (index + fraction) * 100 / editions.length + "%");
      }
    });
    if (!animated) return;

    const entry = rects.map(({top}, i) => {
      if (!i) return 1;
      // Quantise well below a visible opacity step. Fractional viewport
      // units can otherwise produce a zero-pixel mask in Chromium.
      return Math.round(progress(1 - top / height, .18, .82) * 10000) / 10000;
    });
    const pos = -rects[book].top * (plates.length - 1) / (rects[book].height - height);
    pages(Math.min(plates.length - 1, Math.max(0, pos)));
    reels.forEach((reel, i) => {
      const opening = entry[i], closing = entry[i+1] || 0;
      const active = i === live || (!scene && i === reels.length - 1);
      // The text and controls fade before the whole plate leaves the screen.
      if (products[i].chapter) {
        reel.toggleAttribute("data-readable", active && opening > (products[i].chapter === "craft" ? .66 : .8) && closing < .32);
      }
      if (reel.hasAttribute("data-live") !== active) reel.toggleAttribute("data-live", active);
      if (previous[i] === opening && previous[i+1] === entry[i+1]) return;
      reel.style.setProperty("--in", String(opening));
      reel.style.setProperty("--out", String(closing));
      reel.toggleAttribute("data-away", !opening || closing === 1);
      reel.toggleAttribute("data-arriving", opening > 0 && opening < 1);
      reel.toggleAttribute("data-leaving", closing > 0 && closing < 1);
    });
    previous = entry;
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(paint);
  }

  // A sticky element can still be inside the viewport while its chapter
  // is faded. Reveal a tab destination before passing it keyboard input.
  function onFocus(event: FocusEvent) {
    const target = event.target;
    if (!media.matches || !(target instanceof HTMLElement) || !target.matches(":focus-visible")) return;
    const reel = target.closest<HTMLElement>(".reel");
    if (!reel) return;
    if (reel.parentElement?.dataset.chapter) paint();
    if (!reel.hasAttribute("data-live") || reel.hasAttribute("data-arriving") || reel.hasAttribute("data-leaving")) {
      const track = reel.parentElement!;
      const end = track.dataset.chapter && track.getBoundingClientRect().top < 0;
      track.scrollIntoView({block:end ? "end" : "start",behavior:"instant"});
      paint();
    }
  }

  paint();
  main.addEventListener("focusin", onFocus);
  window.addEventListener("scroll", schedule, {passive:true});
  window.addEventListener("resize", schedule);
  window.addEventListener("pageshow", schedule);
  media.addEventListener("change", schedule);
  return () => {
    matte.onload = null;
    cancelAnimationFrame(raf);
    main.removeEventListener("focusin", onFocus);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    window.removeEventListener("pageshow", schedule);
    media.removeEventListener("change", schedule);
  };
}
