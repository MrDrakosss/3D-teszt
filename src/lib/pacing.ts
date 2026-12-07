import { clamp } from './math';

export interface PacingState {
  /** Index of the room whose segment the progress is in. */
  room: number;
  /** Progress through that room's segment (0–1). */
  segmentT: number;
  /** Progress through the segment's travel part (0–1; stays 1 during the hold). */
  travelT: number;
  /** True during the hold: the camera does not move and the room title shows. */
  holding: boolean;
}

/**
 * The pacing rule shared by every interior source: total scroll is split into equal
 * segments, one per room; the first `travel` share of each segment moves the camera and
 * the rest holds it still.
 */
export function mapProgress(progress: number, rooms: number, travel = 0.7): PacingState {
  if (rooms < 1) throw new Error('mapProgress needs at least one room');
  const t = clamp(Number.isFinite(progress) ? progress : 0, 0, 1);
  const scaled = t * rooms;
  const room = Math.min(rooms - 1, Math.floor(scaled));
  const segmentT = clamp(scaled - room, 0, 1);
  const travelShare = clamp(travel, 0.0001, 1);
  return {
    room,
    segmentT,
    travelT: clamp(segmentT / travelShare, 0, 1),
    holding: segmentT >= travelShare,
  };
}

/** The scroll progress at which a room's hold starts (handy for jumping to a room). */
export function holdStart(room: number, rooms: number, travel = 0.7): number {
  return (room + travel) / rooms;
}
