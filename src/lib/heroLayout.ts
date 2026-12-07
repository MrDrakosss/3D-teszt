import { HERO, IMAGE_SPACE } from '../config';
import { coverMap, type CoverMap } from './coverMap';

export interface HeroMap extends CoverMap {
  /** True when the plate is narrower than cover and the sky/lake are extended around it. */
  letterboxed: boolean;
}

/**
 * Lays the 1920×1080 hero art out in a layer box. Landscape: plain `object-fit: cover`.
 * Portrait: scaled so at least HERO.minVisibleWidth image px stay visible, centred on the
 * central house, with the plate placed at HERO.letterboxCenterY.
 */
export function heroMap(boxW: number, boxH: number): HeroMap {
  const { width: iw, height: ih } = IMAGE_SPACE;
  const cover = coverMap(boxW, boxH, iw, ih);
  const fitWidth = boxW / HERO.minVisibleWidth;
  if (cover.scale <= fitWidth) return { ...cover, letterboxed: false };
  const scale = fitWidth;
  const plateH = ih * scale;
  const offsetY = Math.min(Math.max(boxH * HERO.letterboxCenterY - plateH / 2, 0), boxH - plateH);
  return {
    scale,
    offsetX: boxW / 2 - (iw / 2) * scale,
    offsetY,
    imageW: iw,
    imageH: ih,
    boxW,
    boxH,
    letterboxed: true,
  };
}
