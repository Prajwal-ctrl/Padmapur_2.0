import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type Studio = { key: (key: string) => boolean; reset: () => void };

function release(root: T.Object3D) {
  const textures = new Set<T.Texture>();
  const materials = new Set<T.Material>();
  const geometries = new Set<T.BufferGeometry>();
  root.traverse((o) => {
    if (!(o instanceof T.Mesh || o instanceof T.Sprite)) return;
    geometries.add(o.geometry);
    for (const m of [o.material].flat()) materials.add(m);
  });
  materials.forEach((m) => {
    for (const t of Object.values(m))
      if (t instanceof T.Texture) textures.add(t);
    m.dispose();
  });
  textures.forEach((t) => {
    t.dispose();
    if (typeof ImageBitmap !== "undefined" && t.image instanceof ImageBitmap)
      t.image.close();
  });
  geometries.forEach((g) => g.dispose());
}

// A soft, camera-facing contact patch. The GLBs have no baked ground plane.
function contact(size: T.Vector3) {
  const bitmap = document.createElement("canvas");
  bitmap.width = 256;
  bitmap.height = 256;
  const ctx = bitmap.getContext("2d")!;
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, "rgba(12,3,3,.94)");
  gradient.addColorStop(0.48, "rgba(12,3,3,.75)");
  gradient.addColorStop(1, "rgba(12,3,3,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  const patch = new T.Sprite(
    new T.SpriteMaterial({
      map: new T.CanvasTexture(bitmap),
      depthWrite: false,
    }),
  );
  patch.scale.set(size.x * 1.6, size.y * 0.076, 1);
  patch.position.y = -size.y / 2;
  return patch;
}

// CSS alone cannot light transmissive glass. Give the screen-space refraction
// pass a studio sweep, feathered to the surrounding panel at the edges.
function backdrop(backlit: boolean) {
  const bitmap = document.createElement("canvas");
  bitmap.width = 512;
  bitmap.height = 512;
  const ctx = bitmap.getContext("2d")!;
  const glow = ctx.createRadialGradient(256, 280, 0, 256, 256, 256);
  glow.addColorStop(0, backlit ? "#f2ce9c" : "#b97957");
  glow.addColorStop(0.48, backlit ? "#bf8661" : "#915547");
  glow.addColorStop(0.85, backlit ? "#75343a" : "#552432");
  glow.addColorStop(1, "#3f1824");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);
  ctx.globalCompositeOperation = "destination-in";
  for (const [x, y, edge] of [
    [512, 0, 0.33],
    [0, 512, 0.1],
  ]) {
    const mask = ctx.createLinearGradient(0, 0, x, y);
    mask.addColorStop(0, "transparent");
    mask.addColorStop(edge, "black");
    mask.addColorStop(1 - edge, "black");
    mask.addColorStop(1, "transparent");
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, 512, 512);
  }
  const map = new T.CanvasTexture(bitmap);
  map.colorSpace = T.SRGBColorSpace;
  map.premultiplyAlpha = true;
  return map;
}

function lighting(renderer: T.WebGLRenderer, scene: T.Scene) {
  const env = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  try {
    const map = env.fromScene(room);
    scene.environment = map.texture;
    scene.environmentIntensity = 0.72;
    scene.environmentRotation.y = -0.56;
    return map;
  } finally {
    room.dispose();
    env.dispose();
  }
}

export async function createStudio(
  canvas: HTMLCanvasElement,
  url: string,
  signal: AbortSignal,
): Promise<Studio | undefined> {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) throw new Error("WebGL 2 unavailable");
  let frame = 0;
  const cleanup: Array<() => void> = [];
  signal.addEventListener(
    "abort",
    () => {
      cancelAnimationFrame(frame);
      cleanup.forEach((fn) => fn());
      if (!gl.isContextLost())
        gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
    { once: true },
  );
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("Model unavailable");
  const bytes = await response.arrayBuffer();
  if (signal.aborted) return;
  const { scene: model } = await new GLTFLoader().parseAsync(bytes, "");
  // Decoding can finish after Escape, even with a cancelled request.
  if (signal.aborted) {
    release(model);
    return;
  }
  const scene = new T.Scene();
  scene.add(model);
  cleanup.push(() => release(scene));
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  cleanup.push(() => renderer.dispose());
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, canvas.clientWidth < 640 ? 1.5 : 1.75),
  );
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.transmissionResolutionScale = 0.8;
  const sweep = backdrop(url.endsWith("Modern.glb"));
  scene.background = sweep;
  cleanup.unshift(() => sweep.dispose());
  const environment = lighting(renderer, scene);
  cleanup.unshift(() => environment.dispose());
  function softbox(
    color: number,
    intensity: number,
    x: number,
    y: number,
    z: number,
  ) {
    const light = new T.DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }
  softbox(0xffeedc, 0.74, -4, 3, 5);
  softbox(0xffdbab, 2.35, 3, 1, -3);
  softbox(0xfff5ed, 1.45, -3, 2, -2);
  // Ink and gold share a single material on the Royal label. Broaden its
  // highlight so the studio strips do not wash out the burgundy or lettering.
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const m = o.material;
    if (m.name === "Foil Royal") {
      m.metalness = 0.12;
      m.roughness = 0.56;
    }
    if (m.name === "Satin gold") m.roughness = 0.31;
    // The spun closure exports anisotropy without UVs or tangents. The
    // derivative-based tangent frame is undefined and yields black bands.
    if (
      m.name === "Spun champagne" &&
      !o.geometry.hasAttribute("tangent") &&
      !o.geometry.hasAttribute("uv")
    ) {
      m.anisotropy = 0;
      m.roughness = 0.36;
    }
  });
  const bounds = new T.Box3().setFromObject(model);
  const size = bounds.getSize(new T.Vector3());
  model.position.sub(bounds.getCenter(new T.Vector3()));
  const foot = contact(size);
  scene.add(foot);

  const camera = new T.PerspectiveCamera(29, 1, 0.005, 4);
  camera.position.z = 1;
  const controls = new OrbitControls(camera, canvas);
  cleanup.unshift(() => controls.dispose());
  controls.enablePan = false;
  controls.minPolarAngle = Math.PI / 2 - 0.35;
  controls.maxPolarAngle = Math.PI / 2 + 0.21;
  controls.rotateSpeed = 0.72;
  controls.zoomSpeed = 0.85;
  controls.dampingFactor = 0.21;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  function damping() {
    controls.enableDamping = !motion.matches;
  }
  damping();
  motion.addEventListener("change", damping);
  cleanup.unshift(() => motion.removeEventListener("change", damping));

  // Coalesce changes, then sleep as soon as OrbitControls finishes damping.
  function draw() {
    const moving = controls.update();
    foot.material.opacity = T.MathUtils.smoothstep(
      camera.position.y / camera.position.length(),
      -0.045,
      0.01,
    );
    renderer.render(scene, camera);
    return moving;
  }
  // Keep the same decay time on high-refresh phones and slower GPUs.
  let lastFrame = 0;
  function schedule() {
    if (frame || signal.aborted) return;
    if (!lastFrame) lastFrame = performance.now();
    frame = requestAnimationFrame((now) => {
      const dt = Math.max(8, now - lastFrame);
      controls.dampingFactor = dt > 100 ? 1 : 1 - Math.pow(0.79, dt * 0.06);
      const moving = draw();
      controls.dampingFactor = 0.21;
      lastFrame = moving && controls.enableDamping ? now : 0;
      frame = 0;
      if (lastFrame) schedule();
    });
  }
  let fit = 0;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const zoom = fit ? controls.getDistance() / fit : 1;
    // Reserve space for the near rim as well as the crown and cut foot.
    fit =
      (0.551 * Math.max(size.y, Math.max(size.x, size.z) / camera.aspect)) /
        Math.tan(T.MathUtils.degToRad(camera.fov * 0.5)) +
      size.z * 0.26;
    controls.minDistance = fit * 0.54;
    controls.maxDistance = fit * 1.55;
    camera.position.setLength(fit * zoom);
    schedule();
  }
  function reset() {
    controls.enableDamping = false;
    controls.update();
    camera.position.set(0, 0.022, 1).setLength(fit);
    controls.update();
    damping();
    schedule();
  }
  function key(k: string) {
    switch (k) {
      case "ArrowLeft":
        controls.rotateLeft(-0.26);
        break;
      case "ArrowRight":
        controls.rotateLeft(0.26);
        break;
      case "ArrowUp":
        controls.rotateUp(0.1);
        break;
      case "ArrowDown":
        controls.rotateUp(-0.1);
        break;
      case "+":
      case "=":
        controls.dollyIn(0.84);
        break;
      case "-":
        controls.dollyOut(0.84);
        break;
      case "Home":
        reset();
        break;
      default:
        return false;
    }
    return true;
  }
  resize();
  reset();
  cancelAnimationFrame(frame);
  frame = 0;
  lastFrame = 0;
  draw();
  const viewport = new T.Vector2();
  const observer = new ResizeObserver(() => {
    renderer.getSize(viewport);
    if (canvas.clientWidth !== viewport.x || canvas.clientHeight !== viewport.y)
      resize();
  });
  observer.observe(canvas);
  controls.addEventListener("change", schedule);
  cleanup.unshift(() => {
    observer.disconnect();
    controls.removeEventListener("change", schedule);
  });
  return { key, reset };
}
