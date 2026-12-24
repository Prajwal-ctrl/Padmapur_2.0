export type BottlePose = {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
  camX: number;
  camY: number;
  camZ: number;
  lookY: number;
};

export type ChapterId = 'river' | 'object' | 'turn' | 'sizes' | 'gift';

export type Chapter = {
  id: ChapterId;
  start: number;
  end: number;
  kicker: string;
  count: string;
  title: string;
  emphasis: string;
  copy: string;
  progressLabel: string;
  progressEnd: string;
};

export const CHAPTERS: Chapter[] = [
  {
    id: 'river',
    start: 0,
    end: 0.18,
    kicker: 'FROM THE GODAVARI',
    count: '02 / THE JOURNEY',
    title: 'A bottle rising\nfrom the river.',
    emphasis: 'from the river.',
    copy: 'Mist lifts from the ghats. Padmapur Kumbha Jal appears as a keepsake of Simhastha 2027 — water held with the same gravity as the place it comes from.',
    progressLabel: 'THE RIVER',
    progressEnd: 'RISE',
  },
  {
    id: 'object',
    start: 0.18,
    end: 0.38,
    kicker: 'A CLOSER LOOK',
    count: '02 / THE OBJECT',
    title: 'Made to be\nremembered.',
    emphasis: 'remembered.',
    copy: 'Glass, gold, and the Nashik ghat label emerge through a campaign film captured frame by frame as you scroll.',
    progressLabel: 'THE OBJECT',
    progressEnd: 'SEAL',
  },
  {
    id: 'turn',
    start: 0.38,
    end: 0.58,
    kicker: 'LIGHT ON GLASS',
    count: '02 / THE TURN',
    title: 'Turn it in the\nhand of light.',
    emphasis: 'hand of light.',
    copy: 'Water circles the bottle before the camera moves close to the illustrated label. Keep scrolling to move through each frame.',
    progressLabel: 'SCROLL TO TURN',
    progressEnd: '360°',
  },
  {
    id: 'sizes',
    start: 0.58,
    end: 0.78,
    kicker: 'TWO MEASURES',
    count: '02 / THE COLLECTION',
    title: 'A keepsake, and\na welcome.',
    emphasis: 'a welcome.',
    copy: '250 ml for the pocket and the journey. 500 ml for the table of honour — hotels, civic chambers, and a guest’s first glass of Nashik.',
    progressLabel: '250 ML',
    progressEnd: '500 ML',
  },
  {
    id: 'gift',
    start: 0.78,
    end: 1,
    kicker: 'THE SANGRAH BOX',
    count: '02 / THE GIFT',
    title: 'Given where it\nmatters most.',
    emphasis: 'matters most.',
    copy: 'Presented to municipal corporations, five-star hotels, and government delegates. Corporate gifting follows as the next chapter.',
    progressLabel: 'GIFT BOX',
    progressEnd: 'SETTLE',
  },
];

const KEYS: { at: number; pose: BottlePose }[] = [
  {
    at: 0,
    pose: { x: 0.15, y: -0.85, z: 0.4, rotX: 0.18, rotY: 0.35, rotZ: 0.04, scale: 0.72, camX: 1.4, camY: 1.7, camZ: 7.4, lookY: 0.9 },
  },
  {
    at: 0.18,
    pose: { x: 0, y: 0, z: 0, rotX: 0.02, rotY: 0.55, rotZ: 0, scale: 1, camX: 2, camY: 2.35, camZ: 6.65, lookY: 1.55 },
  },
  {
    at: 0.38,
    pose: { x: 0.05, y: 0.05, z: 0, rotX: -0.04, rotY: 1.05, rotZ: 0, scale: 1.04, camX: 1.6, camY: 2.1, camZ: 6.2, lookY: 1.5 },
  },
  {
    at: 0.58,
    pose: { x: 0, y: 0.02, z: 0, rotX: 0.06, rotY: Math.PI * 2 + 0.2, rotZ: 0.02, scale: 1, camX: 1.8, camY: 2.2, camZ: 6.5, lookY: 1.5 },
  },
  {
    at: 0.68,
    pose: { x: 0.08, y: 0.08, z: 0, rotX: 0.02, rotY: Math.PI * 2 + 0.45, rotZ: 0, scale: 0.82, camX: 1.7, camY: 2.15, camZ: 6.4, lookY: 1.45 },
  },
  {
    at: 0.78,
    pose: { x: 0, y: -0.05, z: 0, rotX: 0, rotY: Math.PI * 2 + 0.7, rotZ: 0, scale: 1.12, camX: 1.5, camY: 2.05, camZ: 6.1, lookY: 1.5 },
  },
  {
    at: 1,
    pose: { x: 0.12, y: -0.55, z: 0.8, rotX: 0.12, rotY: Math.PI * 2 + 0.15, rotZ: -0.04, scale: 0.42, camX: 0.4, camY: 1.8, camZ: 7.2, lookY: 0.7 },
  },
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function mixPose(a: BottlePose, b: BottlePose, t: number): BottlePose {
  const e = easeInOut(t);
  return {
    x: lerp(a.x, b.x, e),
    y: lerp(a.y, b.y, e),
    z: lerp(a.z, b.z, e),
    rotX: lerp(a.rotX, b.rotX, e),
    rotY: lerp(a.rotY, b.rotY, e),
    rotZ: lerp(a.rotZ, b.rotZ, e),
    scale: lerp(a.scale, b.scale, e),
    camX: lerp(a.camX, b.camX, e),
    camY: lerp(a.camY, b.camY, e),
    camZ: lerp(a.camZ, b.camZ, e),
    lookY: lerp(a.lookY, b.lookY, e),
  };
}

export function poseAt(progress: number, reducedMotion = false): BottlePose {
  if (reducedMotion) return KEYS[2].pose;
  const p = Math.max(0, Math.min(1, progress));
  for (let i = 0; i < KEYS.length - 1; i += 1) {
    const from = KEYS[i];
    const to = KEYS[i + 1];
    if (p >= from.at && p <= to.at) {
      const t = (p - from.at) / Math.max(0.0001, to.at - from.at);
      return mixPose(from.pose, to.pose, t);
    }
  }
  return KEYS[KEYS.length - 1].pose;
}

export function chapterAt(progress: number): Chapter {
  const p = Math.max(0, Math.min(1, progress));
  return CHAPTERS.find((chapter) => p < chapter.end) ?? CHAPTERS[CHAPTERS.length - 1];
}

export function chapterLocalProgress(progress: number, chapter: Chapter) {
  return Math.max(0, Math.min(1, (progress - chapter.start) / Math.max(0.0001, chapter.end - chapter.start)));
}

export function sizeBlend(progress: number) {
  if (progress < 0.58) return 0;
  if (progress > 0.78) return 1;
  return (progress - 0.58) / 0.2;
}
