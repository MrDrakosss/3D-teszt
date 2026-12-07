import { describe, expect, it } from 'vitest';
import { boxToImage, coverMap, imageToBox } from './coverMap';

describe('coverMap', () => {
  it('crops the sides of a 16:9 image in a portrait box', () => {
    const m = coverMap(390, 844, 1920, 1080);
    expect(m.scale).toBeCloseTo(844 / 1080);
    expect(m.offsetY).toBeCloseTo(0);
    const centre = imageToBox(m, 0.5, 0.5);
    expect(centre.x).toBeCloseTo(195);
    expect(centre.y).toBeCloseTo(422);
  });

  it('crops top and bottom in an ultra-wide box', () => {
    const m = coverMap(2000, 600, 1920, 1080);
    expect(m.offsetX).toBeCloseTo(0);
    expect(m.offsetY).toBeLessThan(0);
  });

  it('round-trips', () => {
    const m = coverMap(1440, 900, 1920, 1080, 0.3, 0.7);
    const p = imageToBox(m, 0.25, 0.6);
    const back = boxToImage(m, p.x, p.y);
    expect(back.x).toBeCloseTo(0.25);
    expect(back.y).toBeCloseTo(0.6);
  });

  it('respects the focus point like object-position', () => {
    const m = coverMap(390, 844, 1920, 1080, 0, 0.5);
    expect(m.offsetX).toBeCloseTo(0);
  });
});
