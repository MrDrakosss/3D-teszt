import type { Point, Quad } from '../../config';
import type { PacingState } from '../../lib/pacing';

export type SourceKind = 'video' | 'images' | 'three' | 'placeholder';

/**
 * One way of rendering the interior walkthrough. Every source follows the same pacing
 * (travel/hold per room) and can tell where the laptop screen is on screen.
 */
export interface InteriorSource {
  readonly kind: SourceKind;
  /** Builds the DOM/canvas inside the stage and loads what is needed for the first frame. */
  mount(stage: HTMLElement): Promise<void>;
  resize(width: number, height: number): void;
  render(pacing: PacingState): void;
  /** Laptop display corners in viewport px (TL, TR, BR, BL), or null when not in view. */
  getScreenQuad(): Quad | null;
  /** Outline (viewport px) of what stands in front of the screen, if anything. */
  getScreenOccluder?(): Point[] | null;
  /** 0–1: how visible the study (and so the laptop) currently is. */
  getLaptopVisibility(): number;
  /** Pauses any continuous work while the interior is hidden. */
  setActive(active: boolean): void;
  destroy(): void;
}
