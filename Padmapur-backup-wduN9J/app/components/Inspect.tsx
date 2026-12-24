"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { asset, type Edition } from "../lib/media";
export default function Inspect({
  item,
  trigger,
  close,
}: {
  item: Edition;
  trigger: React.RefObject<HTMLButtonElement>;
  close: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const reset = useRef(() => {});
  const [status, state] = useState("loading");
  const [msg, set] = useState("Opening the model…");
  useLayoutEffect(() => {
    const d = dialog.current!,
      c = ref.current!;
    const root = document.documentElement,
      opener = trigger.current;
    const top = window.scrollY,
      left = window.scrollX,
      old = root.style.overflow;
    root.style.overflow = "hidden";
    d.showModal();
    const lost = (e: Event) => {
      e.preventDefault();
      state("failed");
      set("3D interrupted. Still view shown.");
    };
    c.addEventListener("webglcontextlost", lost);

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
      r.setPixelRatio(
        Math.min(innerWidth < 760 ? 1.25 : 1.75, devicePixelRatio),
      );
      r.setClearColor(0x221415);
      const env = new T.PMREMGenerator(r),
        room = new RoomEnvironment(),
        tex = env.fromScene(room);
      s.environment = tex.texture;
      s.environmentIntensity = 0.78;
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
      const model = await new GLTFLoader().loadAsync(asset(item.model));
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
      const bounds = new T.Box3().setFromObject(model.scene);
      const center = bounds.getCenter(new T.Vector3()),
        size = bounds.getSize(new T.Vector3());
      model.scene.position.sub(center);
      const rim = new T.DirectionalLight(0xffdfb5, 1.7);
      rim.position.set(-1, 1, -1);
      s.add(rim, model.scene);
      reset.current = () => {
        s.rotation.y = 0;
        const distance =
          (Math.max(size.y, Math.hypot(size.x, size.z) / camera.aspect) *
            0.61) /
          Math.tan((camera.fov * Math.PI) / 360);
        controls.minDistance = distance * 0.43;
        controls.maxDistance = distance * 2.2;
        controls.target.set(0, 0, 0);
        camera.position.set(0, distance * 0.025, distance);
        controls.update();
        render();
      };
      reset.current();
      state("ready");
      render();
      set("Drag or use ← → to turn • Pinch or scroll to zoom");
    }
    start().catch(() => {
      if (alive) {
        state("failed");
        set("3D unavailable. Showing the edition artwork.");
      }
    });
    return () => {
      alive = false;
      dispose();
      c.removeEventListener("webglcontextlost", lost);
      d.close();
      root.style.overflow = old;
      opener?.focus({ preventScroll: true });
      window.scrollTo({ left, top, behavior: "instant" });
    };
  }, [item, trigger]);
  return (
    <dialog
      ref={dialog}
      aria-modal="true"
      aria-label={"Inspect " + item.name}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (e.key !== "Tab") return;
        const list = Array.from(
          e.currentTarget.querySelectorAll<HTMLElement>(
            "button:enabled,canvas[tabindex='0']",
          ),
        );
        const index = list.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        list[(index + (e.shiftKey ? -1 : 1) + list.length) % list.length].focus(
          { preventScroll: true },
        );
      }}
    >
      <div className="viewerBar">
        <strong>{item.name}</strong>
        <button onClick={close}>Close ×</button>
      </div>
      <div className="viewport">
        <canvas
          tabIndex={status === "ready" ? 0 : -1}
          ref={ref}
          aria-label="Bottle model. Use left and right arrows to rotate."
        />
        {status !== "ready" && <img src={asset(item.img)} alt={item.name} />}
      </div>
      <p role="status">{msg}</p>
      <button
        className="line"
        disabled={status !== "ready"}
        onClick={() => reset.current()}
      >
        Reset camera
      </button>
    </dialog>
  );
}
