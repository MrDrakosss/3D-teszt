import { describe, expect, it } from 'vitest';
import { doorwayFrame, mixFrames, projectPoint, resolveCamera } from './camera';

const box = { w: 1500, h: 1000, vw: 1440, vh: 900 };

describe('2D dolly camera', () => {
  it('never shows an edge of the image', () => {
    const cam = resolveCamera({ zoom: 1.2, fx: 0, fy: 0 }, box);
    expect(cam.x).toBe(0);
    expect(cam.y).toBe(0);
    const far = resolveCamera({ zoom: 1.2, fx: 1, fy: 1 }, box);
    expect(far.x + box.w * 1.2).toBeCloseTo(box.vw);
    expect(far.y + box.h * 1.2).toBeCloseTo(box.vh);
  });

  it('centres the focus point when it can', () => {
    const cam = resolveCamera({ zoom: 2, fx: 0.5, fy: 0.5 }, box);
    const p = projectPoint({ x: 0.5, y: 0.5 }, cam, box);
    expect(p.x).toBeCloseTo(720);
    expect(p.y).toBeCloseTo(450);
  });

  it('pushes into a doorway until it fills the screen', () => {
    const f = doorwayFrame({ x0: 0.7, y0: 0.2, x1: 0.8, y1: 0.6 }, box, 10);
    expect(f.zoom).toBeCloseTo(1440 / 150);
    expect(doorwayFrame({ x0: 0.7, y0: 0.2, x1: 0.8, y1: 0.6 }, box, 4).zoom).toBe(4);
  });

  it('interpolates zoom geometrically', () => {
    expect(mixFrames({ zoom: 1, fx: 0, fy: 0 }, { zoom: 4, fx: 1, fy: 1 }, 0.5).zoom).toBeCloseTo(2);
  });
});
