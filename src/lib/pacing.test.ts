import { describe, expect, it } from 'vitest';
import { holdStart, mapProgress } from './pacing';

describe('mapProgress (70/30 travel/hold)', () => {
  it('starts in the first room, travelling', () => {
    expect(mapProgress(0, 4)).toEqual({ room: 0, segmentT: 0, travelT: 0, holding: false });
  });

  it('splits scroll into equal segments', () => {
    expect(mapProgress(0.25, 4).room).toBe(1);
    expect(mapProgress(0.5, 4).room).toBe(2);
    expect(mapProgress(0.75, 4).room).toBe(3);
  });

  it('travels for the first 70% of a segment', () => {
    const mid = mapProgress(0.25 + 0.35 * 0.25, 4);
    expect(mid.room).toBe(1);
    expect(mid.travelT).toBeCloseTo(0.5);
    expect(mid.holding).toBe(false);
  });

  it('holds for the last 30% and the camera stays put', () => {
    const a = mapProgress(0.25 + 0.75 * 0.25, 4);
    const b = mapProgress(0.25 + 0.95 * 0.25, 4);
    expect(a.holding).toBe(true);
    expect(b.holding).toBe(true);
    expect(a.travelT).toBe(1);
    expect(b.travelT).toBe(1);
  });

  it('switches exactly at the 70% boundary', () => {
    expect(mapProgress((0 + 0.7) / 4, 4).holding).toBe(true);
    expect(mapProgress((0 + 0.69) / 4, 4).holding).toBe(false);
    expect(holdStart(2, 4)).toBeCloseTo(0.675);
  });

  it('ends holding in the last room and clamps out-of-range input', () => {
    expect(mapProgress(1, 4)).toEqual({ room: 3, segmentT: 1, travelT: 1, holding: true });
    expect(mapProgress(1.7, 4).room).toBe(3);
    expect(mapProgress(-1, 4).room).toBe(0);
    expect(mapProgress(Number.NaN, 4).room).toBe(0);
  });

  it('supports a custom split', () => {
    expect(mapProgress(0.5 / 2, 2, 0.5).holding).toBe(true);
  });
});
