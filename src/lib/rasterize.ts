/**
 * Draws an SVG element into a canvas once, at a fixed pixel size.
 *
 * A live SVG with blur and turbulence filters is re-rasterised by the browser whenever it
 * moves or scales (parallax, the ×6 approach zoom). As a canvas it becomes a plain GPU
 * texture: moving or scaling it costs nothing and its memory stays fixed.
 */
export async function rasterizeSvg(svg: SVGSVGElement, canvas: HTMLCanvasElement, width: number, height: number): Promise<void> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  const markup = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    // Size and draw in the same task, so the canvas never shows an empty frame.
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    ctx.drawImage(img, 0, 0, width, height);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Device pixel ratio, capped: beyond this the extra pixels are not worth their memory. */
export const cappedDpr = (max: number) => Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, max);
