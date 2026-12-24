import { craftsmanship, type Detail } from "./craftsmanship";
import type { Edition } from "./media";

export type StudioPaint = (bounds: DOMRect, animated: boolean) => void;
const clamp = (x: number) => Math.min(1, Math.max(0,x));
const ease = (t: number) => t*t*(3-2*t);
const mix = (a: number,b: number,t: number) => a+(b-a)*t;

// Twenty-five units per study. The last reveal gets a longer pullback.
export function beats(count: number) {
  return Array.from({length:count}, (_,i) => ({
    start: i ? i * 25 + (i === count-1 ? 5 : 2) : 0,
    end: i === count-1 ? count * 25 : i * 25 + 18,
  }));
}

export function visitDetail(track: HTMLElement, index: number, count: number, instant: boolean) {
  const r = track.getBoundingClientRect();
  const {start,end} = beats(count)[index];
  const distance = r.height - track.querySelector<HTMLElement>("[data-studio]")!.offsetHeight;
  const top = scrollY + r.top + distance * (start+end)/(50*count);
  window.scrollTo({top,behavior:instant ? "instant" : "smooth"});
}

export const plateKey = (v: Detail) => v.src + (v.back ? "#back" : "");

// Coordinates in screen pixels of the centre of the artwork and its scaled height.
// Interpolating the centre (instead of the crop rectangle) keeps the image rigid.
function shot(edition: Edition, v: Detail, w: number, h: number) {
  const phone = w/h < 1.2;
  const base = edition.id === "Royal";
  const pouch = edition.id === "Pouch";
  const photo = !edition.model;
  let x = phone ? .5 : .695, y = phone ? .328 : .465;
  let u = .5, f = (v.focus ?? 50)/100;
  let size: number;
  if (v.full) {
    x = phone ? .5 : .68;
    y = phone ? .33 : .47;
    f = base ? .47 : pouch ? .52 : .485;
    size = phone ? Math.min(h*(base ? .58 : pouch ? .56 : .51),w*(pouch ? 1.22 : 1.8))
      : Math.min(h*(base ? .99 : pouch ? .81 : .77),w*(pouch ? .68 : .93));
  } else if (base) {
    if (v.dial) {
      x = phone ? .46 : .66;
      u = .627; f = .476;
      size = phone ? Math.min(w*.94,h*.54) : Math.min(w*.59,h*.9);
    } else if (v.label === "Crown") {
      f = .45; u = .56;
      size = phone ? Math.min(w*.94,h*.5) : Math.min(w*.54,h*.85,830);
    } else {
      u = .66; f = .54;
      size = phone ? Math.min(w*1.27,h*.61) : Math.min(w*.73,h*1.06,1200);
    }
  } else if (pouch) {
    size = phone ? Math.min(w*1.72,h*1.1) : Math.min(w*.86,h*1.53,1320);
    if(v.back) size *= 1.1;
  } else if (photo) {
    const gold = edition.id === "Gold";
    const can = edition.id === "Silver";
    size = phone ? Math.min(w*(can ? 1.95 : 2.28),h*1.46)
      : Math.min(w*(can ? 1.17 : 1.36),h*(can ? 1.9 : 2.22),gold ? 2010 : 1440);
    if (f < .2) y = phone ? .27 : .37;
    if (v.label === "Trees") size *= 1.07;
  } else if (v.label === "Silhouette") {
    size = (phone ? .51 : .83)*h;
  } else {
    size = phone ? Math.min(2.62*w,1.42*h) : Math.min(1.51*w,2.36*h,1950);
    if (f < .2) { y = phone ? .29 : .36; size *= 1.08; }
  }
  const aspect = base ? v.label === "Crown" ? 960/620 : 1672/941 : photo ? edition.ratio : .8;
  return {x:x*w+(.5-u)*aspect*size, y:y*h+(.5-f)*size, size, aspect};
}

export function studioTrack(stage: HTMLElement, edition: Edition, change: (i: number)=>void): StudioPaint {
  const views = craftsmanship[edition.id];
  const stops = beats(views.length);
  const panels = Array.from(stage.querySelectorAll<HTMLElement>("[data-panel]"));
  const images = panels.map(p=>p.querySelector<HTMLElement>("[data-print]")!);
  const nav = stage.querySelector<HTMLElement>("[data-rail]")!;
  const buttons = Array.from(nav.querySelectorAll("button"));
  const keys = panels.map(p=>p.dataset.panel);
  const ids = views.map(v=>keys.indexOf(plateKey(v)));
  let last = -1, active = -1, width = 0, height = 0, previousMotion = false;
  let shots: ReturnType<typeof shot>[] = [];
  let tabs: {x:number;w:number}[] = [];
  return (rect, animated) => {
    const w = stage.offsetWidth, h = stage.offsetHeight;
    const p = clamp(-rect.top / Math.max(1, rect.height-h));
    const resize = w !== width || h !== height;
    if (!resize && last === p && previousMotion === animated) return;
    if (resize || previousMotion !== animated) {
      width = w; height = h;
      shots = views.map(v=>shot(edition,v,w,h));
      tabs = buttons.map(el=>({x:el.offsetLeft,w:el.offsetWidth}));
    }
    last = p;
    previousMotion = animated;
    const time = p * views.length * 25;
    const start = Math.max(0,stops.findIndex(s=>time <= s.end));
    const a = time < stops[start].start ? start-1 : start;
    const b = Math.min(a+1,views.length-1);
    const phase = a===b ? 0 : clamp((time-stops[a].end)/(stops[b].start-stops[a].end));
    const index = phase < .5 ? a : b;
    if (active !== index) {
      active = index;
      change(index);
    }
    const t = animated ? ease(phase) : index-a;
    const glow = 4*t*(1-t);
    const same = ids[a] === ids[b];
    const final = views[b].full;
    const light = animated ? clamp((time-stops[a].start)/(stops[a].end-stops[a].start)) : 0;
    const gleam = Math.sin(Math.PI*light);
    const styles = stage.style;
    styles.setProperty("--travelled",p*100+"%");
    styles.setProperty("--underline",mix(tabs[a].x,tabs[b].x,t)+"px");
    styles.setProperty("--measure",mix(tabs[a].w,tabs[b].w,t)+"px");
    styles.setProperty("--turn",String(glow));
    styles.setProperty("--beam",String(t));
    // Pass the join through the subject as the headline changes.
    const seam = 1.1*t-.05 + (w/h<1.2 ? 0 : .15)*glow;
    styles.setProperty("--edge-position",seam*100+"%");
    styles.setProperty("--drift",String(light));
    styles.setProperty("--gleam",String(gleam));
    stage.toggleAttribute("data-changing",glow>.8);
    stage.toggleAttribute("data-wipe",!same && t>0 && t<1);
    panels.forEach((panel,j)=>{
      const incoming = j===ids[b] && !same;
      const show = incoming ? t>0 : j===ids[a] && (same || t<1);
      panel.hidden = !show;
      if (!show) return;
      panel.toggleAttribute("data-incoming",incoming && t<1);
      const first = shots[a], second = shots[b];
      const q = same ? t : incoming ? 1 : 0;
      const frame = incoming ? second : first;
      // On an artwork change keep two opaque prints on opposite sides of
      // a moving edge. Start the final print close and pull it into place.
      const dolly = same ? 1 : incoming ? 1+(final ? .56 : .06)*(1-t) : 1+.065*t;
      const breathe = views[a].full || views[a].dial ? 0 : edition.id === "Royal" ? .029 : .009;
      const size = mix(first.size,second.size,q)*dolly*(1+breathe*gleam);
      const x = mix(first.x,second.x,q)-size*frame.aspect/2;
      const y = mix(first.y,second.y,q)-size/2;
      const print = images[j];
      print.style.width = 1000*frame.aspect+"px";
      print.style.transform = "translate3d("+x+"px,"+y+"px,0) scale("+size/1000+")";
    });
  };
}
