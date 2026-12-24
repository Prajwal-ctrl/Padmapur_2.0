"use client";
import { useEffect, useRef, useState } from "react";
import { asset } from "../lib/cinema";
export default function Inspect({
  id,
  close,
}: {
  id: string;
  close: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [msg, set] = useState("Opening the model…");
  useEffect(() => {
    const d = dialog.current!,
      c = ref.current!;
    d.showModal();
    let alive = true,
      dispose = () => {};
    async function start() {
      const [T, { GLTFLoader }, { OrbitControls }, { RoomEnvironment }] =
        await Promise.all([
          import("three"),
          import("three/examples/jsm/loaders/GLTFLoader.js"),
          import("three/examples/jsm/controls/OrbitControls.js"),
          import("three/examples/jsm/environments/RoomEnvironment.js"),
        ]);
      if (!alive) return;
      const ctx = c.getContext("webgl2", { antialias: true });
      if (!ctx) throw Error();
      const r = new T.WebGLRenderer({ canvas: c, context: ctx }),
        s = new T.Scene(),
        camera = new T.PerspectiveCamera(33, 1, 0.005, 4);
      r.setPixelRatio(Math.min(1.6, devicePixelRatio));
      r.setClearColor(0x39211b);
      const env = new T.PMREMGenerator(r),
        room = new RoomEnvironment(),
        tex = env.fromScene(room);
      s.environment = tex.texture;
      s.environmentIntensity = 0.62;
      r.toneMapping = T.ACESFilmicToneMapping;
      r.toneMappingExposure = 0.93;
      const controls = new OrbitControls(camera, c);
      camera.position.set(0, 0.11, 0.407);
      controls.target.set(0, 0.099, 0);
      controls.enablePan = false;
      controls.minDistance = 0.24;
      controls.maxDistance = 0.72;
      controls.update();
      const render = () => {
        if (alive) r.render(s, camera);
      };
      const keys = (e: KeyboardEvent) => {
        if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
          e.preventDefault();
          s.rotation.y += e.key === "ArrowLeft" ? -0.25 : 0.25;
          render();
        }
      };
      const resize = new ResizeObserver(() => {
        r.setSize(c.clientWidth, c.clientHeight, false);
        camera.aspect = c.clientWidth / c.clientHeight;
        camera.updateProjectionMatrix();
        render();
      });
      resize.observe(c);
      controls.addEventListener("change", render);
      c.addEventListener("keydown", keys);
      function clear(obj: import("three").Object3D) {
        obj.traverse((o) => {
          if (o instanceof T.Mesh) {
            o.geometry.dispose();
            for (const m of [o.material].flat()) {
              for (const t of Object.values(m))
                if (t instanceof T.Texture) t.dispose();
              m.dispose();
            }
          }
        });
      }
      dispose = () => {
        resize.disconnect();
        controls.dispose();
        c.removeEventListener("keydown", keys);
        clear(s);
        room.dispose();
        tex.dispose();
        env.dispose();
        r.dispose();
      };
      const model = await new GLTFLoader().loadAsync(asset(id + ".glb"));
      if (!alive) {
        clear(model.scene);
        return;
      }
      model.scene.traverse((o) => {
        if (o instanceof T.Mesh && o.material.name.startsWith("Foil")) {
          o.material.metalness = 0.09;
          o.material.roughness = 0.54;
        }
      });
      s.add(model.scene);
      render();
      set("Drag or use ← → to turn • Pinch or scroll to zoom");
      c.focus();
    }
    start().catch(() => {
      if (alive)
        set("3D unavailable. Close to return to the still photograph.");
    });
    return () => {
      alive = false;
      dispose();
      d.close();
    };
  }, [id]);
  return (
    <dialog ref={dialog} onCancel={close} aria-label="Inspect bottle">
      <button onClick={close}>Close ×</button>
      <canvas
        tabIndex={0}
        ref={ref}
        aria-label="Bottle model. Use left and right arrows to rotate."
      />
      <p role="status">{msg}</p>
    </dialog>
  );
}
