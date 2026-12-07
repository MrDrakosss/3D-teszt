import { VIDEO, type Quad } from '../../config';
import { assetUrl, loadImage } from '../../lib/assets';
import { coverMap, imageToBox, type CoverMap } from '../../lib/coverMap';
import { lerp, range } from '../../lib/math';
import type { PacingState } from '../../lib/pacing';
import type { InteriorSource } from './types';

/**
 * Source A: scroll scrubs one continuous walkthrough video through `currentTime`.
 * The video needs frequent keyframes (see README). When seeking is slow and an extracted
 * frame sequence exists, frames are drawn on a canvas instead.
 */
export class VideoScrubSource implements InteriorSource {
  readonly kind = 'video' as const;
  private video: HTMLVideoElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private frames: HTMLImageElement[] = [];
  private useFrames = false;
  private target = 0;
  private seekStarted = 0;
  private seekTimes: number[] = [];
  private map: CoverMap | null = null;
  private lastPacing: PacingState | null = null;

  constructor(
    private readonly path: string | null,
    private readonly frameFiles: string[],
    private readonly roomCount: number,
  ) {}

  async mount(stage: HTMLElement) {
    const wrap = document.createElement('div');
    wrap.className = 'video-source';
    stage.appendChild(wrap);

    if (this.path) {
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.setAttribute('aria-hidden', 'true');
      video.src = assetUrl(this.path);
      wrap.appendChild(video);
      this.video = video;
      video.addEventListener('seeked', this.onSeeked);
      await new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(resolve, 6000);
        video.addEventListener('loadeddata', () => (window.clearTimeout(timer), resolve()), { once: true });
        video.addEventListener('error', () => (window.clearTimeout(timer), reject(new Error('Video failed to load'))), { once: true });
      });
    }

    if (this.frameFiles.length) {
      const canvas = document.createElement('canvas');
      canvas.className = 'video-source__frames';
      wrap.appendChild(canvas);
      this.canvas = canvas;
      // First frame now, the rest in the background.
      this.frames[0] = await loadImage(assetUrl(this.frameFiles[0]));
      this.frameFiles.slice(1).forEach((file, i) => {
        loadImage(assetUrl(file))
          .then((img) => {
            this.frames[i + 1] = img;
          })
          .catch(() => undefined);
      });
      if (!this.video) this.useFrames = true;
    }
    this.syncMode();
    this.resize(window.innerWidth, window.innerHeight);
  }

  private get duration() {
    if (this.video && Number.isFinite(this.video.duration)) return this.video.duration;
    return this.frameFiles.length / VIDEO.framesPerSecond;
  }

  private get naturalSize() {
    if (this.video?.videoWidth) return { w: this.video.videoWidth, h: this.video.videoHeight };
    const f = this.frames[0];
    return f ? { w: f.naturalWidth, h: f.naturalHeight } : { w: 1920, h: 1080 };
  }

  private syncMode() {
    if (this.video) this.video.style.display = this.useFrames ? 'none' : 'block';
    if (this.canvas) this.canvas.style.display = this.useFrames ? 'block' : 'none';
  }

  private onSeeked = () => {
    if (this.seekStarted) {
      this.seekTimes.push(performance.now() - this.seekStarted);
      if (this.seekTimes.length > 8) this.seekTimes.shift();
      const avg = this.seekTimes.reduce((a, b) => a + b, 0) / this.seekTimes.length;
      if (this.seekTimes.length >= 5 && avg > VIDEO.stutterMs && this.frames.length) {
        this.useFrames = true;
        this.syncMode();
      }
    }
    this.seekStarted = 0;
    this.seek();
  };

  private seek() {
    const video = this.video;
    if (!video || this.useFrames || video.seeking) return;
    if (Math.abs(video.currentTime - this.target) < 1 / 60) return;
    this.seekStarted = performance.now();
    video.currentTime = this.target;
  }

  private drawFrame() {
    const canvas = this.canvas;
    if (!canvas || !this.frames.length) return;
    let index = Math.round(this.target * VIDEO.framesPerSecond);
    index = Math.min(this.frameFiles.length - 1, Math.max(0, index));
    // Nearest loaded frame at or before the target.
    while (index > 0 && !this.frames[index]) index--;
    const frame = this.frames[index];
    if (!frame) return;
    const g = canvas.getContext('2d');
    const m = this.map;
    if (!g || !m) return;
    g.drawImage(frame, m.offsetX, m.offsetY, m.imageW * m.scale, m.imageH * m.scale);
  }

  resize(width: number, height: number) {
    const { w, h } = this.naturalSize;
    this.map = coverMap(width, height, w, h);
    if (this.canvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(width * dpr);
      this.canvas.height = Math.round(height * dpr);
      this.canvas.style.width = `${width}px`;
      this.canvas.style.height = `${height}px`;
      this.canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (this.lastPacing) this.render(this.lastPacing);
  }

  render(p: PacingState) {
    this.lastPacing = p;
    const holds = VIDEO.holdTimes.slice(0, this.roomCount).map((t) => Math.min(t, this.duration || t));
    const from = p.room === 0 ? 0 : holds[p.room - 1];
    this.target = lerp(from, holds[p.room], p.travelT);
    if (this.useFrames) this.drawFrame();
    else this.seek();
  }

  getScreenQuad(): Quad | null {
    if (!this.map || this.getLaptopVisibility() <= 0) return null;
    return VIDEO.laptopQuad.map((p) => imageToBox(this.map!, p.x, p.y)) as Quad;
  }

  getLaptopVisibility() {
    const p = this.lastPacing;
    if (!p || p.room !== this.roomCount - 1) return 0;
    return range(p.travelT, 0.85, 1);
  }

  setActive(active: boolean) {
    if (!active) this.video?.pause();
  }

  destroy() {
    this.video?.removeEventListener('seeked', this.onSeeked);
    this.video?.parentElement?.remove();
    this.canvas?.parentElement?.remove();
    this.video = null;
    this.canvas = null;
  }
}
