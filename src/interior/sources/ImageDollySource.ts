import { PACING, type Point, type Quad, type RoomConfig } from '../../config';
import { easeIn, easeInOut, easeOut, range } from '../../lib/math';
import type { PacingState } from '../../lib/pacing';
import { doorwayFrame, frameOf, mixFrames, projectPoint, projectQuad, resolveCamera, type Cam2D, type Frame2D, type ImageBox } from './camera';
import type { InteriorSource, SourceKind } from './types';

type Picture = HTMLImageElement | HTMLCanvasElement;

interface Layer {
  room: RoomConfig;
  picture: Picture;
  el: HTMLDivElement;
  light: HTMLDivElement;
  iw: number;
  ih: number;
  box: ImageBox;
  cam: Cam2D;
  opacity: number;
}

/**
 * Source B: one wide render per room. The camera "moves" by scaling and translating the
 * image; leaving a room pushes into its doorway and crossfades into the next room.
 */
export class ImageDollySource implements InteriorSource {
  readonly kind: SourceKind;
  private layers: Layer[] = [];
  private vw = 1;
  private vh = 1;
  private portrait = false;
  private last: PacingState | null = null;

  constructor(
    private readonly rooms: RoomConfig[],
    private readonly pictures: Picture[],
    private readonly reduced: boolean,
    kind: SourceKind = 'images',
  ) {
    this.kind = kind;
  }

  async mount(stage: HTMLElement) {
    this.layers = this.rooms.map((room, i) => {
      const picture = this.pictures[i];
      const el = document.createElement('div');
      el.className = 'dolly-layer';
      el.dataset.room = room.id;
      picture.classList.add('dolly-layer__picture');
      if (picture instanceof HTMLImageElement) {
        picture.alt = '';
        picture.draggable = false;
      }
      el.appendChild(picture);
      const light = document.createElement('div');
      light.className = 'dolly-layer__light';
      el.appendChild(light);
      stage.appendChild(el);
      const iw = picture instanceof HTMLImageElement ? picture.naturalWidth : picture.width;
      const ih = picture instanceof HTMLImageElement ? picture.naturalHeight : picture.height;
      return { room, picture, el, light, iw, ih, box: { w: 1, h: 1, vw: 1, vh: 1 }, cam: { x: 0, y: 0, z: 1 }, opacity: 0 };
    });
    this.resize(window.innerWidth, window.innerHeight);
  }

  resize(width: number, height: number) {
    this.vw = width;
    this.vh = height;
    this.portrait = width < height;
    for (const l of this.layers) {
      const s = Math.max(width / l.iw, height / l.ih);
      l.box = { w: l.iw * s, h: l.ih * s, vw: width, vh: height };
      l.picture.style.width = `${l.box.w}px`;
      l.picture.style.height = `${l.box.h}px`;
    }
    if (this.last) this.render(this.last);
  }

  private frame(l: Layer, which: 'start' | 'hold'): Frame2D {
    return frameOf(l.room[which], this.portrait);
  }

  private door(l: Layer): Frame2D {
    return l.room.doorway ? doorwayFrame(l.room.doorway, l.box, PACING.doorwayMaxZoom) : this.frame(l, 'hold');
  }

  render(p: PacingState) {
    this.last = p;
    const { room, travelT } = p;
    for (const l of this.layers) l.opacity = 0;
    const cur = this.layers[room];
    const prev = room > 0 ? this.layers[room - 1] : null;

    if (this.reduced) {
      // No camera moves: rooms change with a short crossfade.
      cur.cam = resolveCamera(this.frame(cur, 'hold'), cur.box);
      cur.opacity = prev ? range(travelT, ...PACING.reducedCrossfade) : 1;
      if (prev) {
        prev.cam = resolveCamera(this.frame(prev, 'hold'), prev.box);
        prev.opacity = 1;
      }
    } else if (!prev) {
      cur.cam = resolveCamera(mixFrames(this.frame(cur, 'start'), this.frame(cur, 'hold'), easeInOut(travelT)), cur.box);
      cur.opacity = 1;
    } else {
      const out = easeIn(range(travelT, 0, PACING.doorwayPortion));
      prev.cam = resolveCamera(mixFrames(this.frame(prev, 'hold'), this.door(prev), out), prev.box);
      prev.opacity = 1;
      const [a, b] = PACING.crossfade;
      cur.opacity = easeInOut(range(travelT, a, b));
      cur.cam = resolveCamera(mixFrames(this.frame(cur, 'start'), this.frame(cur, 'hold'), easeOut(range(travelT, a, 1))), cur.box);
    }

    for (const l of this.layers) {
      const visible = l.opacity > 0.001;
      l.el.style.visibility = visible ? 'inherit' : 'hidden';
      if (!visible) continue;
      l.el.style.opacity = l.opacity.toFixed(4);
      l.picture.style.transform = `translate3d(${l.cam.x.toFixed(2)}px, ${l.cam.y.toFixed(2)}px, 0) scale(${l.cam.z.toFixed(5)})`;
      // Light layer drifts a little faster than the image: slight multi-layer parallax.
      const hold = resolveCamera(this.frame(l, 'hold'), l.box);
      const k = PACING.overlayParallax;
      l.light.style.transform = `translate3d(${((l.cam.x - hold.x) * k).toFixed(2)}px, ${((l.cam.y - hold.y) * k).toFixed(2)}px, 0) scale(${(1 + (l.cam.z - hold.z) * k).toFixed(4)})`;
    }
  }

  private studyLayer(): Layer | undefined {
    return this.layers.find((l) => l.room.laptopQuad);
  }

  getScreenQuad(): Quad | null {
    const l = this.studyLayer();
    if (!l || !l.room.laptopQuad || l.opacity <= 0) return null;
    return projectQuad(l.room.laptopQuad, l.cam, l.box);
  }

  getScreenOccluder(): Point[] | null {
    // Only the real photo has the mug; the drawn placeholder rooms do not.
    if (this.kind !== 'images') return null;
    const l = this.studyLayer();
    if (!l || !l.room.laptopOccluder || l.opacity <= 0) return null;
    return l.room.laptopOccluder.map((p) => projectPoint(p, l.cam, l.box));
  }

  getLaptopVisibility() {
    return this.studyLayer()?.opacity ?? 0;
  }

  setActive() {
    // Purely DOM-driven: nothing runs between renders.
  }

  destroy() {
    for (const l of this.layers) l.el.remove();
    this.layers = [];
  }

  get viewport() {
    return { width: this.vw, height: this.vh };
  }
}
