import { asset, type Edition } from "./media";
import { packaging, type PhotoEdition } from "./packaging";

export type Detail = {
  label: string; alt: string; src: string; title?: string;
  focus?: number; back?: boolean; full?: boolean; dial?: boolean;
};
type Views = Detail[];

// Heritage and Modern use three focal points on their own approved portrait.
// Royal has four independent photographs, including the interactive seal.
const heritage = "/atelier/heritage.webp";
const modern = "/atelier/modern.webp";

// Percentage from the top of each supplied photograph to the pictured detail.
type Focus = [label: string, title: string, y: number, alt: string, back?: boolean];
function photoViews(id: PhotoEdition["id"], studies: Focus[]): Views {
  const item = packaging.find(p => p.id === id)!;
  const src = asset(item.img);
  const full = id === "Pouch" ? "Full pouch" : id === "Silver" ? "Full can" : "Full bottle";
  return [
    ...studies.map(([label,title,focus,alt,back]) => ({ label, title, focus, alt, back, src })),
    { label: full, full: true, src, alt: item.name + " · " + item.size },
  ];
}

export const craftsmanship: Record<Edition["id"], Views> = {
  Silver: photoViews("Silver", [
    ["Ghats", "Steps in ink", 64, "The black outline of the ghats reflected in water"],
    ["Lotus", "A single lotus", 29, "A black lotus above the Padmapur lettering"],
    ["Ring pull", "A silver ring", 9, "The raised rim and silver ring pull of the can"],
  ]),
  Green: photoViews("Green", [
    ["Waves", "River currents", 68, "Green lines ripple below the river steps"],
    ["Trees", "In the shade", 60, "Trees line the steps beside the spire"],
    ["Seal", "A leaf of green", 14, "A green ribbon with a white lotus crosses the cap"],
  ]),
  Gold: photoViews("Gold", [
    ["Spire", "Morning gold", 59, "The spire and the trees in warm golden light"],
    ["Lotus", "Open petals", 32, "The golden lotus above the name"],
    ["Crown", "The golden cap", 13, "A lotus in relief on the ridged golden crown"],
  ]),
  Pouch: photoViews("Pouch", [
    ["River", "Over the steps", 65, "A saffron flag above the illustrated riverbank"],
    ["Arch", "A golden arch", 26, "A pointed golden arch framing a lotus"],
    ["Reverse", "A wave of gold", 61, "Gold lines across the back of the pouch", true],
  ]),
  Heritage: [
    { label: "Watercolour", focus: 58, title: "Watercolour label", src: heritage,
      alt: "A watercolour of the Nashik ghats on the Heritage label" },
    { label: "Ivory frame", focus: 34, title: "The ivory arch", src: heritage,
      alt: "A fine golden border follows the pointed arch of the ivory label" },
    { label: "Neck seal", focus: 14, title: "Burgundy seal", src: heritage,
      alt: "Burgundy ribbon and a gold lotus on the neck of Heritage" },
    { label: "Full bottle", full: true, src: heritage,
      alt: "Heritage with rounded shoulders and an ivory watercolour label" },
  ],
  Royal: [
    { label: "Crystal base", title: "A lotus\nof light.", src: "/atelier/crystal.webp",
      alt: "Light tracing lotus petals in the crystal base" },
    { label: "Lotus seal", title: "The seal", dial: true, src: "/atelier/seal.webp",
      alt: "A gold lotus seal set into a burgundy ribbon" },
    { label: "Crown", title: "The crown", src: "/film/gold.webp",
      alt: "A lotus and curling stems engraved around the golden crown" },
    { label: "Full bottle", full: true, src: "/atelier/royal.webp",
      alt: "Royal Heritage against a beam of burgundy light" },
  ],
  Modern: [
    { label: "Silhouette", focus: 49, title: "Glass silhouette", src: modern,
      alt: "The clean shoulders and straight glass sides of Modern Heirloom" },
    { label: "Skyline", focus: 60, title: "A golden skyline", src: modern,
      alt: "The temple skyline and its reflection, drawn in gold on clear glass" },
    { label: "Gold cap", focus: 10, title: "Brushed gold", src: modern,
      alt: "A softly brushed champagne-gold cap above the glass neck" },
    { label: "Full bottle", full: true, src: modern,
      alt: "Modern Heirloom with a golden skyline printed on clear glass" },
  ],
};
