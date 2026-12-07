import type { CameraFrame, Point, Quad, Rect } from '../../config';
import { clamp, lerp } from '../../lib/math';

/** A resolved 2D camera over a cover-fitted image: translate (x, y) then scale z, origin 0 0. */
export interface Cam2D {
  x: number;
  y: number;
  z: number;
}

export interface Frame2D {
  zoom: number;
  fx: number;
  fy: number;
}

export interface ImageBox {
  /** Cover-fitted size of the image at zoom 1. */
  w: number;
  h: number;
  vw: number;
  vh: number;
}

export function frameOf(c: CameraFrame, portrait: boolean): Frame2D {
  return { zoom: Math.max(1, portrait && c.zoomPortrait ? c.zoomPortrait : c.zoom), fx: c.x, fy: c.y };
}

/** Camera that pushes into a doorway until the opening fills the viewport. */
export function doorwayFrame(d: Rect, box: ImageBox, maxZoom: number): Frame2D {
  const rw = (d.x1 - d.x0) * box.w;
  const rh = (d.y1 - d.y0) * box.h;
  const zoom = clamp(Math.max(box.vw / rw, box.vh / rh), 1, maxZoom);
  return { zoom, fx: (d.x0 + d.x1) / 2, fy: (d.y0 + d.y1) / 2 };
}

/** Zoom interpolates geometrically (constant perceived speed), focus linearly. */
export function mixFrames(a: Frame2D, b: Frame2D, t: number): Frame2D {
  return { zoom: a.zoom * Math.pow(b.zoom / a.zoom, t), fx: lerp(a.fx, b.fx, t), fy: lerp(a.fy, b.fy, t) };
}

/** Centres the focus point, clamped so the image always covers the viewport. */
export function resolveCamera(f: Frame2D, box: ImageBox): Cam2D {
  const z = Math.max(1, f.zoom);
  const w = box.w * z;
  const h = box.h * z;
  return {
    z,
    x: clamp(box.vw / 2 - f.fx * w, box.vw - w, 0),
    y: clamp(box.vh / 2 - f.fy * h, box.vh - h, 0),
  };
}

export function projectPoint(p: Point, cam: Cam2D, box: ImageBox): Point {
  return { x: cam.x + p.x * box.w * cam.z, y: cam.y + p.y * box.h * cam.z };
}

export function projectQuad(q: Quad, cam: Cam2D, box: ImageBox): Quad {
  return q.map((p) => projectPoint(p, cam, box)) as Quad;
}
