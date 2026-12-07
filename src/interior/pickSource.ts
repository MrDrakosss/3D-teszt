import manifest from 'virtual:asset-manifest';
import { BOARD, ROOMS, SOURCE_OVERRIDE_PARAM, THREE_SOURCE, VIDEO } from '../config';
import { bestImageUrl, hasAsset, loadImage } from '../lib/assets';
import { hasWebGL, isTouchDevice, prefersReducedMotion } from '../lib/motion';
import { drawPlaceholderRoom } from './placeholder';
import { ImageDollySource } from './sources/ImageDollySource';
import type { InteriorSource, SourceKind } from './sources/types';
import { VideoScrubSource } from './sources/VideoScrubSource';

const frameFiles = () => manifest.filter((f) => f.startsWith(VIDEO.framesDir) && /\.(jpe?g|webp|png)$/i.test(f)).sort();

/**
 * Chooses the interior source from the assets that exist:
 * A (video, or its frame sequence) → B (room renders) → C (3D model / procedural) → B with
 * canvas placeholders when WebGL is unavailable. Narrow touch screens prefer B over A.
 */
export function chooseSourceKind(): SourceKind {
  const webgl = hasWebGL();
  const override = new URLSearchParams(location.search).get(SOURCE_OVERRIDE_PARAM) as SourceKind | null;
  if (override === 'three' && webgl) return 'three';
  if (override === 'placeholder' || override === 'images' || override === 'video') return override;

  const hasVideo = hasAsset(VIDEO.path) || frameFiles().length > 0;
  const hasRooms = ROOMS.every((r) => hasAsset(r.image));
  const narrowTouch = isTouchDevice() && window.innerWidth < BOARD.mobileBreakpoint;
  if (hasVideo && !(narrowTouch && hasRooms)) return 'video';
  if (hasRooms) return 'images';
  if (webgl) return 'three';
  return 'placeholder';
}

export async function createInteriorSource(kind: SourceKind): Promise<InteriorSource> {
  const reduced = prefersReducedMotion();
  if (kind === 'video') {
    return new VideoScrubSource(hasAsset(VIDEO.path) ? VIDEO.path : null, frameFiles(), ROOMS.length);
  }
  if (kind === 'three') {
    const { ThreeSource } = await import('./sources/ThreeSource');
    return new ThreeSource(ROOMS, hasAsset(THREE_SOURCE.modelPath) ? THREE_SOURCE.modelPath : null);
  }
  if (kind === 'images') {
    // Enough pixels for the deepest zoom of the hold frames on this screen.
    const target = Math.max(window.innerWidth, window.innerHeight * 1.6) * Math.min(window.devicePixelRatio || 1, 2) * 1.15;
    const pictures = await Promise.all(
      ROOMS.map((room, i) =>
        hasAsset(room.image) ? loadImage(bestImageUrl(room.image, target)).catch(() => drawPlaceholderRoom(room, i)) : Promise.resolve(drawPlaceholderRoom(room, i)),
      ),
    );
    return new ImageDollySource(ROOMS, pictures, reduced);
  }
  return new ImageDollySource(
    ROOMS,
    ROOMS.map((room, i) => drawPlaceholderRoom(room, i)),
    reduced,
    'placeholder',
  );
}
