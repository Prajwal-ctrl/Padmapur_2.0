export type DecodedFrame = {
  image: HTMLImageElement | ImageBitmap;
  release(): void;
};

// Fall back to an object URL for browsers without a working WebP bitmap
// decoder. Both paths consume the same response and make one HTTP request.
async function decodeImage(
  blob: Blob,
  signal: AbortSignal,
): Promise<DecodedFrame> {
  const url = URL.createObjectURL(blob);
  const image = new Image();
  const release = () => image.removeAttribute("src");
  signal.addEventListener("abort", release, { once: true });
  try {
    image.decoding = "async";
    image.src = url;
    await image.decode();
    return { image, release };
  } finally {
    URL.revokeObjectURL(url);
    signal.removeEventListener("abort", release);
  }
}

export async function loadFrame(
  url: string,
  signal: AbortSignal,
  retry: boolean,
): Promise<DecodedFrame> {
  // The sequence directory is versioned. Reuse compressed responses even
  // when a decoded frame has been dropped from our application cache.
  const response = await fetch(url, {
    signal,
    cache: retry ? "reload" : "force-cache",
  });
  if (!response.ok) throw new Error("Frame HTTP " + response.status);
  const blob = await response.blob();
  if (signal.aborted) throw signal.reason;
  if (typeof createImageBitmap === "function") {
    try {
      const image = await createImageBitmap(blob);
      return { image, release: () => image.close() };
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }
  return decodeImage(blob, signal);
}
