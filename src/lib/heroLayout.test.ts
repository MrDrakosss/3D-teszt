import { describe, expect, it } from 'vitest';
import { heroMap } from './heroLayout';
import { imageToBox } from './coverMap';

describe('heroMap', () => {
  it('is plain cover on desktop', () => {
    const m = heroMap(1440, 900);
    expect(m.letterboxed).toBe(false);
    expect(m.scale).toBeCloseTo(900 / 1080);
  });

  it('letterboxes on a phone and keeps 1000 image px visible', () => {
    const m = heroMap(390, 844);
    expect(m.letterboxed).toBe(true);
    expect(m.scale).toBeCloseTo(0.39);
    const left = imageToBox(m, 460 / 1920, 0.5).x;
    const right = imageToBox(m, 1460 / 1920, 0.5).x;
    expect(left).toBeCloseTo(0);
    expect(right).toBeCloseTo(390);
    expect(m.offsetY).toBeGreaterThan(0);
    expect(m.offsetY + 1080 * m.scale).toBeLessThan(844);
  });
});
