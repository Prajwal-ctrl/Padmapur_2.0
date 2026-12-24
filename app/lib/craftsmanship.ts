import type { Edition } from "./media";

type Detail = { label: string; alt: string; src: string };
type Study = Detail & { title: string; action: string; next: 0 | 1 | 2 | 3 };
type Seal = Detail & { dial: true };
type Portrait = Detail & { full: true };
type Views = [Study, Study | Seal, Study, Portrait];

// Heritage and Modern use three focal points on their own approved portrait.
// Royal has four independent photographs, including the interactive seal.
const heritage = "/atelier/heritage.webp";
const modern = "/atelier/modern.webp";

export const craftsmanship: Record<Edition["id"], Views> = {
  Heritage: [
    { label: "Watercolour", title: "Watercolour label", src: heritage,
      alt: "A watercolour of the Nashik ghats on the Heritage label", action: "Follow the arch", next: 1 },
    { label: "Ivory frame", title: "The ivory arch", src: heritage,
      alt: "A fine golden border follows the pointed arch of the ivory label", action: "See the neck seal", next: 2 },
    { label: "Neck seal", title: "Burgundy seal", src: heritage,
      alt: "Burgundy ribbon and a gold lotus on the neck of Heritage", action: "See the full bottle", next: 3 },
    { label: "Full bottle", full: true, src: heritage,
      alt: "Heritage with rounded shoulders and an ivory watercolour label" },
  ],
  Royal: [
    { label: "Crystal base", title: "A lotus\nof light.", src: "/atelier/crystal.webp",
      alt: "Light tracing lotus petals in the crystal base", action: "Explore the seal", next: 1 },
    { label: "Lotus seal", dial: true, src: "/atelier/seal.webp",
      alt: "A gold lotus seal set into a burgundy ribbon" },
    { label: "Crown", title: "The crown", src: "/film/gold.webp",
      alt: "A lotus and curling stems engraved around the golden crown", action: "Explore the seal", next: 1 },
    { label: "Full bottle", full: true, src: "/atelier/royal.webp",
      alt: "Royal Heritage against a beam of burgundy light" },
  ],
  Modern: [
    { label: "Silhouette", title: "Glass silhouette", src: modern,
      alt: "The clean shoulders and straight glass sides of Modern Heirloom", action: "Trace the skyline", next: 1 },
    { label: "Skyline", title: "A golden skyline", src: modern,
      alt: "The temple skyline and its reflection, drawn in gold on clear glass", action: "See the brushed cap", next: 2 },
    { label: "Gold cap", title: "Brushed gold", src: modern,
      alt: "A softly brushed champagne-gold cap above the glass neck", action: "See the full bottle", next: 3 },
    { label: "Full bottle", full: true, src: modern,
      alt: "Modern Heirloom with a golden skyline printed on clear glass" },
  ],
};
