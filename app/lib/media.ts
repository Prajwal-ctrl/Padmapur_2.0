import { packaging, pouchBack } from "./packaging";

export const asset = (file: string) => "/film/" + file;
export const plates = {
  hero: "dusk.webp",
  phone: "phone.webp",
  origin: "origin.webp",
  lotus: "lotus-light.webp",
  base: "petals.webp",
  reveal: "royal-master.webp",
};
export const editions = [
  {
    name: "Heritage",
    size: "500 ml",
    id: "Heritage",
    img: "642.webp",
    model: "Heritage.glb",
    note: "आई, त्या सकाळचे रंग अजूनही आठवतात.",
    translation: "Aai, I still remember the colours of that morning.",
    detail: "The colours of the Godavari.",
    shelf: null,
    outline:
      "M.405 .071 Q.402 .052 .50 .052 Q.594 .052 .594 .071 L.597 .133 .583 .145 .583 .186 Q.586 .215 .624 .25 Q.68 .292 .678 .352 L.68 .87 Q.68 .92 .636 .915 Q.50 .932 .36 .915 Q.315 .91 .315 .867 L.32 .35 Q.32 .3 .37 .255 Q.416 .21 .416 .18 L.416 .14 .403 .13Z",
    copy: "An ivory arch frames a watercolour of the ghats. The colours of the river soften at the edge of the paper.",
  },
  {
    name: "Royal Heritage",
    size: "500 ml",
    id: "Royal",
    img: "0a6.webp",
    model: "Royal.glb",
    note: "काही आठवणी जपून ठेवायच्या असतात.",
    translation: "Some memories are meant to be kept.",
    detail: "The ghats, reflected in gold.",
    shelf: "home.webp",
    outline:
      "M.40 .062 Q.4 .042 .50 .042 Q.60 .042 .60 .062 L.60 .143 .58 .155 .58 .19 Q.58 .215 .639 .245 L.64 .253 .739 .327 .739 .866 Q.732 .912 .705 .914 Q.50 .94 .297 .914 Q.267 .909 .26 .866 L.26 .327 .36 .253 .36 .245 Q.416 .215 .42 .19 L.42 .155 .4 .143Z",
    copy: "A golden lotus seals a band of burgundy. Below it, a fine line of gold traces the steps down to the Godavari.",
  },
  {
    name: "Modern Heirloom",
    size: "500 ml",
    id: "Modern",
    img: "951.webp",
    model: "Modern.glb",
    note: "आता माझ्या घरातही थोडंसं नाशिक आहे.",
    translation: "Now, a little of Nashik lives in my home.",
    detail: "Nashik, drawn in a single line.",
    shelf: null,
    outline:
      "M.406 .07 Q.406 .057 .5 .057 Q.59 .057 .59 .07 L.59 .145 .584 .151 .584 .184 Q.584 .196 .608 .207 Q.657 .224 .66 .277 L.66 .89 Q.657 .92 .5 .919 Q.34 .919 .34 .89 L.34 .28 Q.34 .225 .39 .207 Q.415 .196 .415 .184 L.415 .15 .406 .145Z",
    copy: "A single golden skyline circles clear glass. Hold it to the light and the river appears between the lines.",
  },
  ...packaging,
] as const;
export type Edition = (typeof editions)[number];

export function portraitStyle(edition: Edition, back = false) {
  const clipPath = "url(#cut" + edition.id + (back ? "Back" : "") + ")";
  if (edition.model !== null) return { clipPath };
  const frame = back ? pouchBack : edition;
  return { clipPath, aspectRatio: String(frame.ratio), objectFit: "cover" as const, objectPosition: frame.position + " center" };
}

export function inspectLabel(edition: Edition) {
  return edition.model ? "Inspect in 360°" : edition.id === "Pouch" ? "View both sides" : "View details";
}

export const gift = "gift-concept.webp";
export const details = [
  [
    "gold.webp",
    "The crown",
    "A small lotus on the seal echoes the petals around the gold crown.",
  ],
  [
    "seal.webp",
    "The burgundy seal",
    "A narrow ribbon of burgundy draws the eye from the crown to the shoulders.",
  ],
  [
    "relief.webp",
    "The medallion",
    "A lotus in miniature, its petals raised just enough to catch the light.",
  ],
  [
    "river.webp",
    "The ghats",
    "Look closely. The temple spires appear twice, once above the steps and once in the water.",
  ],
  [
    "edge.webp",
    "Gold on garnet",
    "A fine gold border follows the curve of the arch.",
  ],
  [
    "petals.webp",
    "The crystal foot",
    "The last detail lies beneath the label, where the light gathers in each cut petal.",
  ],
];
