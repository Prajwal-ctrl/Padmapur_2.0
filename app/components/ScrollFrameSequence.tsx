'use client';

import { useEffect, useRef } from 'react';

const frameCache = new Map<string, HTMLImageElement>();

function loadFrame(url: string) {
  const cached = frameCache.get(url);
  if (cached) return cached;
  const image = new Image();
  image.decoding = 'async';
  image.src = url;
  frameCache.set(url, image);
  return image;
}

type Props = {
  folder: string;
  frames: number;
  progress: number;
  label: string;
  className?: string;
  fit?: 'cover' | 'contain';
};

export default function ScrollFrameSequence({ folder, frames, progress, label, className = '', fit = 'cover' }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef(1);
  const previousFrameRef = useRef(1);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const fitRef = useRef(fit);
  const frame = Math.max(1, Math.min(frames, Math.round(progress * (frames - 1)) + 1));
  frameRef.current = frame;
  fitRef.current = fit;

  const draw = () => {
    const canvas = canvasRef.current;
    const image = imageRef.current;
    if (!canvas || !image?.complete || !image.naturalWidth) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const scale = fitRef.current === 'cover'
      ? Math.max(pixelWidth / image.naturalWidth, pixelHeight / image.naturalHeight)
      : Math.min(pixelWidth / image.naturalWidth, pixelHeight / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    context.clearRect(0, 0, pixelWidth, pixelHeight);
    context.drawImage(image, (pixelWidth - drawWidth) / 2, (pixelHeight - drawHeight) / 2, drawWidth, drawHeight);
  };

  useEffect(() => {
    let active = true;
    const urlFor = (index: number) => `${folder}/ezgif-frame-${String(index).padStart(3, '0')}.jpg`;
    const image = loadFrame(urlFor(frame));
    const paint = () => {
      if (!active || frameRef.current !== frame) return;
      imageRef.current = image;
      draw();
    };
    if (image.complete && image.naturalWidth) {
      paint();
    } else {
      image.addEventListener('load', paint, { once: true });
    }

    // Warm a few neighboring frames so quick scrolls don't leave the last
    // decoded image frozen on screen while the newly requested frame loads.
    const direction = frame >= previousFrameRef.current ? 1 : -1;
    previousFrameRef.current = frame;
    for (let offset = 1; offset <= 4; offset += 1) {
      const next = frame + direction * offset;
      if (next >= 1 && next <= frames) loadFrame(urlFor(next));
    }

    return () => {
      active = false;
      image.removeEventListener('load', paint);
    };
  }, [folder, frame, frames]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    draw();
    return () => observer.disconnect();
  }, []);

  return <canvas ref={canvasRef} className={className} role="img" aria-label={label} />;
}
