import type { Point } from '../config';

/** How an image of size imageW×imageH is laid out by `object-fit: cover` inside a box. */
export interface CoverMap {
  scale: number;
  offsetX: number;
  offsetY: number;
  imageW: number;
  imageH: number;
  boxW: number;
  boxH: number;
}

/**
 * Same maths as CSS `object-fit: cover` with `object-position: focusX focusY` (fractions).
 * Shared by the headline, the waterline, the hotspot and every interior camera.
 */
export function coverMap(boxW: number, boxH: number, imageW: number, imageH: number, focusX = 0.5, focusY = 0.5): CoverMap {
  const scale = Math.max(boxW / imageW, boxH / imageH);
  return {
    scale,
    offsetX: (boxW - imageW * scale) * focusX,
    offsetY: (boxH - imageH * scale) * focusY,
    imageW,
    imageH,
    boxW,
    boxH,
  };
}

/** Image-space fractions → box pixels. */
export function imageToBox(map: CoverMap, fx: number, fy: number): Point {
  return { x: map.offsetX + fx * map.imageW * map.scale, y: map.offsetY + fy * map.imageH * map.scale };
}

/** Box pixels → image-space fractions. */
export function boxToImage(map: CoverMap, x: number, y: number): Point {
  return { x: (x - map.offsetX) / (map.imageW * map.scale), y: (y - map.offsetY) / (map.imageH * map.scale) };
}

/** Image-space y fraction → box pixels (handy for horizontal lines such as the waterline). */
export const imageYToBox = (map: CoverMap, fy: number) => map.offsetY + fy * map.imageH * map.scale;
