export const asset = (name: string) =>
  (typeof window !== "undefined" &&
    (window as Window & { film?: Record<string, string> }).film?.[name]) ||
  "/film/" + name;
export const frame = (i: number) =>
  asset("turn" + String(i).padStart(2, "0") + ".webp");
const clamp = (n: number) => Math.min(1, Math.max(0, n));
export function cinema() {
  const scenes = Array.from(
    document.querySelectorAll<HTMLElement>("main section"),
  );
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const lite = !!(
    navigator as Navigator & { connection?: { saveData: boolean } }
  ).connection?.saveData;
  const turn = document.querySelector<HTMLImageElement>("#turn")!;
  const flower = document.querySelector<HTMLImageElement>("#bloom")!;
  let bud = -1;
  const root = document.documentElement;
  const header = document.querySelector("header")!;
  let raf = 0,
    desired = -1,
    dead = false;
  const images = new Map<number, HTMLImageElement>();
  function warm(n: number) {
    if (images.has(n) || n < 0 || n > 40) return;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (!dead && desired === n) turn.src = img.src;
    };
    img.src = frame(n);
    images.set(n, img);
    if (images.size > 13)
      images.delete(
        Array.from(images.keys()).sort(
          (a, b) => Math.abs(b - n) - Math.abs(a - n),
        )[0],
      );
  }
  function update() {
    raf = 0;
    const still = media.matches || lite;
    root.classList.toggle("still", still);
    const h = innerHeight;
    const rects = scenes.map((el) => el.getBoundingClientRect());
    header.style.setProperty(
      "--read",
      String(clamp(scrollY / Math.max(1, root.scrollHeight - h))),
    );
    scenes.forEach((el, i) => {
      const r = rects[i];
      if (r.bottom < 0 || r.top > h * 1.35) return;
      const p = still ? 0 : clamp(-r.top / Math.max(1, r.height - h));
      const y = still ? 0 : Math.max(-1, Math.min(1, r.top / h));
      el.style.setProperty("--shift", String(y));
      el.style.setProperty("--p", String(p));
      if (i === 0) el.style.setProperty("--leave", String(still ? 0 : clamp(-r.top / h)));
      if (i === 2) {
        const k = still ? 20 : Math.round(clamp((p + 0.03) * 1.72) * 20);
        if (k !== bud) {
          bud = k;
          const f = new Image();
          f.onload = () => {
            if (!dead && k === bud) flower.src = f.src;
          };
          f.src = asset("bloom" + String(k).padStart(2, "0") + ".webp");
        }
      }
      if (i === 2)
        el.style.setProperty(
          "--match",
          String(still ? 0 : clamp((p - 0.48) * 2.7)),
        );
      if (i === 3) {
        const n = still ? 40 : Math.round(clamp((p - 0.05) / 0.81) * 40);
        if (n !== desired) {
          const direction = n >= desired ? 1 : -1;
          desired = n;
          warm(n);
          const img = images.get(n);
          if (img?.naturalWidth) turn.src = img.src;
          if (!still) for (let j = 1; j <= 4; j++) warm(n + direction * j);
        }
      }
      if (i === 4)
        el.dataset.step = String(still ? 0 : Math.min(2, Math.floor(p * 3)));
    });
  }
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };
  update();
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  media.addEventListener("change", schedule);
  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    removeEventListener("scroll", schedule);
    removeEventListener("resize", schedule);
    media.removeEventListener("change", schedule);
    images.clear();
    root.classList.remove("still");
  };
}
