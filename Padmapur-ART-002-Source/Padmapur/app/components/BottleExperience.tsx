'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { BottlePose } from '../lib/bottleTimeline';
import ScrollFrameSequence from './ScrollFrameSequence';

type Props = {
  pose: BottlePose;
  manualTurn: number;
  lidOpen: boolean;
  reducedMotion?: boolean;
};

const GLB_PATH = '/padmapur-bottle.glb';

export default function BottleExperience({ pose, manualTurn, lidOpen, reducedMotion = false }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const valuesRef = useRef({ pose, manualTurn, lidOpen, reducedMotion });
  const dragRef = useRef({ active: false, x: 0, y: 0, angle: 0 });
  const modelRef = useRef<THREE.Group | null>(null);
  const restRef = useRef({ x: 0, y: 1.42, z: 0, scale: 1 });
  const [useFallback, setUseFallback] = useState(true);

  useEffect(() => {
    valuesRef.current = { pose, manualTurn, lidOpen, reducedMotion };
  }, [pose, manualTurn, lidOpen, reducedMotion]);

  useEffect(() => {
    let cancelled = false;
    fetch(GLB_PATH, { method: 'HEAD' }).then((response) => {
      if (!cancelled && response.ok) setUseFallback(false);
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || useFallback) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
    camera.position.set(2.0, 2.35, 7.2);
    camera.lookAt(0, 1.4, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffefcf, 0x361820, 1.25));
    const key = new THREE.DirectionalLight(0xffe6bd, 2.1);
    key.position.set(3.5, 5.5, 4);
    key.castShadow = true;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x9fc8d0, 1.65);
    rim.position.set(-4, 3.3, -3.5);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(0xffd591, 0.75);
    fill.position.set(-2, 1.5, 4);
    scene.add(fill);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = new RoomEnvironment();
    const envTexture = pmrem.fromScene(environment, 0.04).texture;
    scene.environment = envTexture;
    environment.dispose();

    const capState: { object: THREE.Object3D; position: THREE.Vector3; rotation: THREE.Euler }[] = [];
    let disposed = false;
    let animationFrame = 0;
    const loader = new GLTFLoader();
    const loadModel = () => loader.load(GLB_PATH, (gltf) => {
      if (disposed) return;
      const root = gltf.scene;
      let bounds = new THREE.Box3().setFromObject(root);
      let size = bounds.getSize(new THREE.Vector3());
      if (size.z > size.y * 1.15) root.rotation.x = Math.PI / 2;
      root.updateMatrixWorld(true);
      bounds = new THREE.Box3().setFromObject(root);
      size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const targetHeight = 3.35;
      const baseScale = targetHeight / Math.max(size.y, 0.001);
      root.scale.setScalar(baseScale);
      restRef.current = {
        x: -center.x * baseScale,
        y: 1.42 - center.y * baseScale,
        z: -center.z * baseScale,
        scale: baseScale,
      };
      root.position.set(restRef.current.x, restRef.current.y, restRef.current.z);

      root.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.castShadow = true;
          object.receiveShadow = true;
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            if (object.name === 'Cap' || object.name.startsWith('Cap ')) {
              material.color.set('#a87629');
              if (material instanceof THREE.MeshStandardMaterial) {
                material.metalness = 0.68;
                material.roughness = 0.28;
                material.transparent = false;
                material.opacity = 1;
                material.depthWrite = true;
                material.needsUpdate = true;
              }
            }
            if (material instanceof THREE.MeshPhysicalMaterial && material.transmission > 0) {
              material.thickness = Math.max(material.thickness, 0.08);
              material.transmission = 0.22;
              material.roughness = 0.1;
              material.metalness = 0.04;
              material.clearcoat = 0.65;
              material.color.setRGB(0.82, 0.9, 0.86);
              material.transparent = true;
              material.opacity = 0.28;
              material.depthWrite = false;
              material.side = THREE.DoubleSide;
              material.needsUpdate = true;
            }
          });
        }
        if (object.name === 'Cap' || object.name === 'Tamper_Seal') {
          capState.push({ object, position: object.position.clone(), rotation: object.rotation.clone() });
        }
      });
      modelRef.current = root;
      scene.add(root);
    }, undefined, () => {
      if (!disposed) setUseFallback(true);
    });
    loadModel();

    const resize = () => {
      const width = mount.clientWidth || 1;
      const height = mount.clientHeight || 1;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.fov = width < 700 ? 29 : 28;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    const animate = () => {
      animationFrame = requestAnimationFrame(animate);
      const { pose: next, manualTurn: manual, lidOpen: open, reducedMotion: calm } = valuesRef.current;
      const root = modelRef.current;
      const rest = restRef.current;
      const mobile = mount.clientWidth < 700;
      if (root) {
        const drag = calm ? 0 : dragRef.current.angle;
        root.rotation.x = next.rotX;
        root.rotation.y = Math.PI + next.rotY + (manual * Math.PI) / 180 + drag;
        root.rotation.z = next.rotZ + Math.sin(next.rotY) * 0.02;
        root.scale.setScalar(rest.scale * next.scale);
        root.position.set(rest.x + next.x, rest.y + next.y, rest.z + next.z);
      }
      const camX = mobile ? next.camX * 0.2 : next.camX;
      const camY = mobile ? next.camY * 0.88 : next.camY;
      const camZ = mobile ? next.camZ * 0.94 + 1.25 : next.camZ + 1.25;
      camera.position.set(camX, camY, camZ);
      camera.lookAt(mobile ? -0.45 : 0, next.lookY, 0);
      capState.forEach(({ object, position, rotation }) => {
        const targetX = open ? position.x + 0.12 : position.x;
        const targetY = open ? position.y + 0.18 : position.y;
        object.position.x = THREE.MathUtils.damp(object.position.x, targetX, 8, 1 / 60);
        object.position.y = THREE.MathUtils.damp(object.position.y, targetY, 8, 1 / 60);
        object.rotation.z = THREE.MathUtils.damp(object.rotation.z, rotation.z + (open ? -0.32 : 0), 8, 1 / 60);
      });
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(animationFrame);
      observer.disconnect();
      modelRef.current = null;
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const mats = Array.isArray(object.material) ? object.material : [object.material];
          mats.forEach((mat) => mat.dispose());
        }
      });
      scene.environment = null;
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [useFallback]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragRef.current = { ...dragRef.current, active: true, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = event.clientX - dragRef.current.x;
    const dy = event.clientY - dragRef.current.y;
    if (Math.abs(dx) > Math.abs(dy) * 0.7) {
      dragRef.current.angle += dx * 0.009;
    }
    dragRef.current.x = event.clientX;
    dragRef.current.y = event.clientY;
  };
  const stopDrag = () => {
    dragRef.current.active = false;
  };

  if (useFallback) {
    return (
      <div
        className="bottle-webgl bottle-fallback"
        aria-label="Cinematic Padmapur product reveal. Scroll to advance the real product frames."
        role="img"
      >
        <ScrollFrameSequence
          folder="/Product_reveal_of_water_bottle_78c776a0-ezgif-split"
          frames={120}
          progress={reducedMotion ? 1 : 0.52 + Math.max(0, Math.min(1, pose.rotY / (Math.PI * 2))) * 0.48}
          label="Real Padmapur product imagery, revealed frame by frame as the page scrolls"
          className="bottle-product-sequence"
          fit="contain"
        />
      </div>
    );
  }

  return (
    <div
      className="bottle-webgl"
      ref={mountRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stopDrag}
      onPointerCancel={stopDrag}
      aria-label="Interactive 3D Padmapur bottle. Drag to rotate; scroll to travel through the story."
      role="img"
    />
  );
}
