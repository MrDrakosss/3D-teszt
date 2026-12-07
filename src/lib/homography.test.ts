import { describe, expect, it } from 'vitest';
import type { Quad } from '../config';
import { applyHomography, lerpQuad, rectQuad, solveHomography, toMatrix3d } from './homography';

describe('homography', () => {
  const src = rectQuad(0, 0, 1440, 900);
  const dst: Quad = [
    { x: 530, y: 104 },
    { x: 818, y: 179 },
    { x: 807, y: 521 },
    { x: 526, y: 406 },
  ];

  it('maps every corner onto the laptop screen', () => {
    const h = solveHomography(src, dst);
    src.forEach((p, i) => {
      const q = applyHomography(h, p);
      expect(q.x).toBeCloseTo(dst[i].x, 6);
      expect(q.y).toBeCloseTo(dst[i].y, 6);
    });
  });

  it('is the identity for identical quads', () => {
    const h = solveHomography(src, src);
    expect(toMatrix3d(h)).toBe('matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)');
  });

  it('interpolates quads', () => {
    const mid = lerpQuad(src, dst, 0.5);
    expect(mid[0]).toEqual({ x: 265, y: 52 });
  });
});
