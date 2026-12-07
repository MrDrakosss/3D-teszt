import { APPROACH, LAPTOP_PUSH, RETURN, type Point, type Quad } from './config';
import { applyHomography, lerpQuad, quadCentre, rectQuad, solveHomography, toMatrix3d } from './lib/homography';
import { lerp } from './lib/math';
import { prefersReducedMotion } from './lib/motion';
import { gsap, lockScroll, resetScroll, ScrollTrigger } from './lib/scroll';
import { createJourneyStore, type JourneyStore } from './state';

/** What the lake act exposes to the director. */
export interface LakeHandle {
  root: HTMLElement;
  zoom: HTMLElement;
  /** Nav, tagline, hint: faded out during the approach. */
  fadeOnZoom: HTMLElement[];
  hotspot: HTMLElement;
  closeUp: HTMLElement | null;
  /** Transform that puts the close-up photo's lamp onto the hotspot at the end of the zoom. */
  closeUpTransform(anchor: Point): { x: number; y: number; origin: string; originX: string; originY: string; scale: number } | null;
  setRippleActive(active: boolean): void;
}

/** What the interior act exposes to the director. */
export interface InteriorHandle {
  stage: HTMLElement;
  /** Renders the first frame (just inside the front door) and parks the scroll there. */
  reset(): void;
  getScreenQuad(): Quad | null;
  setPreviewControl(on: boolean): void;
}

type HistoryJourney = { journey: 'interior' | 'board' };

/** The board's own layout viewport (px). */
interface View {
  w: number;
  h: number;
}

/**
 * Runs every transition of the journey (GSAP timelines) and keeps the state machine,
 * the browser history and the scroll lock in step.
 */
export class Director {
  readonly store: JourneyStore;
  private lake: LakeHandle | null = null;
  private interior: InteriorHandle | null = null;
  private board: HTMLElement | null = null;
  private tl: gsap.core.Timeline | null = null;
  private boardShown = false;

  constructor() {
    const deepLinkBoard = typeof location !== 'undefined' && location.hash === '#projekt';
    this.store = createJourneyStore(deepLinkBoard ? 'board' : 'lake');
    if (!deepLinkBoard && typeof location !== 'undefined' && location.hash) {
      history.replaceState(null, '', location.pathname + location.search);
    }
  }

  attachLake(handle: LakeHandle | null) {
    this.lake = handle;
    if (handle && this.store.get().state !== 'lake') gsap.set(handle.root, { autoAlpha: 0 });
  }
  attachInterior(handle: InteriorHandle | null) {
    this.interior = handle;
    if (handle) gsap.set(handle.stage, { autoAlpha: 0 });
  }
  attachBoard(el: HTMLElement | null) {
    this.board = el;
    if (el && this.store.get().state !== 'board') gsap.set(el, { autoAlpha: 0 });
  }

  /** Global listeners: Escape and the browser back/forward buttons. Returns a cleanup. */
  listen(): () => void {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && this.store.get().state !== 'lake') {
        e.preventDefault();
        this.back();
      }
    };
    const onPop = (e: PopStateEvent) => {
      const state = this.store.get().state;
      const target = (e.state as HistoryJourney | null)?.journey;
      if (state !== 'lake' && state !== 'returning') {
        if (!target) this.startReturn();
      } else if (state === 'lake' && target === 'interior') {
        this.enter({ fromHistory: true });
      } else if (state === 'lake' && target === 'board') {
        this.skip({ fromHistory: true });
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onPop);
    };
  }

  private get reduced() {
    return prefersReducedMotion();
  }

  private killTimeline() {
    this.tl?.kill();
    this.tl = null;
  }

  private hotspotCentre(): Point {
    const lake = this.lake!;
    gsap.set(lake.zoom, { scale: 1 });
    const r = lake.hotspot.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  // ───────────────────────────── Act 2: the approach ─────────────────────────────

  enter({ fromHistory = false } = {}) {
    const lake = this.lake;
    const interior = this.interior;
    if (!lake || !interior || !this.store.send('ENTER')) return;
    if (!fromHistory) history.pushState({ journey: 'interior' } satisfies HistoryJourney, '', '#bent');

    lockScroll(true);
    resetScroll();
    this.store.patch({ interiorScroll: true });
    interior.reset();
    interior.setPreviewControl(false);
    lake.setRippleActive(false);

    const anchor = this.hotspotCentre();
    gsap.set(lake.zoom, { transformOrigin: `${anchor.x}px ${anchor.y}px` });
    gsap.set(interior.stage, { autoAlpha: 0, scale: 1, clearProps: 'transformOrigin' });

    const tl = gsap.timeline({ onComplete: () => this.arrive() });
    this.tl = tl;

    if (this.reduced) {
      tl.to(lake.root, { autoAlpha: 0, duration: APPROACH.reducedMotionFade, ease: 'none' }, 0);
      tl.to(interior.stage, { autoAlpha: 1, duration: APPROACH.reducedMotionFade, ease: 'none' }, APPROACH.reducedMotionFade * 0.4);
      return;
    }

    const d = APPROACH.duration;
    tl.to(lake.zoom, { scale: APPROACH.scale, duration: d, ease: APPROACH.ease }, 0);
    tl.to([...lake.fadeOnZoom, lake.hotspot], { autoAlpha: 0, duration: d * APPROACH.chromeFadePortion, ease: 'power1.out' }, 0);

    const closeUp = lake.closeUp;
    const t = lake.closeUpTransform(anchor);
    if (closeUp && t) {
      const [a, b] = APPROACH.closeUpWindow;
      gsap.set(closeUp, {
        x: t.x,
        y: t.y,
        transformOrigin: t.origin,
        scale: t.scale * APPROACH.closeUpStartScale,
        autoAlpha: 0,
        '--mask-x': t.originX,
        '--mask-y': t.originY,
        '--mask-r': '8%',
      });
      tl.to(closeUp, { scale: t.scale, duration: d * (1 - a), ease: 'power2.in' }, d * a);
      tl.to(closeUp, { autoAlpha: 1, duration: d * (b - a), ease: 'power1.inOut' }, d * a);
      // The soft-edged window onto the close-up opens until it covers the screen.
      tl.to(closeUp, { '--mask-r': '120%', duration: d * (1 - a), ease: 'power2.in' }, d * a);
    }
    tl.to(interior.stage, { autoAlpha: 1, duration: APPROACH.crossfade, ease: 'none' }, d);
  }

  private arrive() {
    const lake = this.lake;
    const interior = this.interior;
    if (!this.store.send('ARRIVED')) return;
    this.tl = null;
    if (lake) gsap.set(lake.root, { autoAlpha: 0 });
    interior?.setPreviewControl(true);
    lockScroll(false);
    ScrollTrigger.refresh();
  }

  // ─────────────────────────── Act 3 → 4: into the laptop ──────────────────────────

  /**
   * The board's own viewport while it is on the laptop: the largest box with the screen's
   * aspect ratio that fits the window. The board lays itself out in this box (its CSS uses
   * `--vw` / `--vh`), so the whole page shows on the screen instead of a cropped slice.
   */
  private previewView(vw: number, vh: number): View {
    const aspect = LAPTOP_PUSH.screenAspect;
    const fit = vw / vh > aspect ? vh * aspect : vw;
    const w = Math.max(fit, LAPTOP_PUSH.minScreenWidth);
    return { w, h: w / aspect };
  }

  /** Lays the board out in `view` and maps that box onto a screen quad. */
  private setBoardQuad(quad: Quad, view: View, glare: number, occluder: Point[] | null = null) {
    const board = this.board;
    if (!board) return;
    const box = rectQuad(0, 0, view.w, view.h);
    const h = solveHomography(box, quad);
    board.style.width = `${view.w}px`;
    board.style.height = `${view.h}px`;
    board.style.setProperty('--vw', `${view.w / 100}px`);
    board.style.setProperty('--vh', `${view.h / 100}px`);
    board.style.transform = toMatrix3d(h);
    board.style.clipPath = occluder ? this.occluderClip(quad, view, occluder) : '';
    board.style.setProperty('--glare', glare.toFixed(3));
  }

  /** The board's box with a hole where something in the room stands in front of the screen. */
  private occluderClip(quad: Quad, view: View, occluder: Point[]): string {
    const toBoard = solveHomography(quad, rectQuad(0, 0, view.w, view.h));
    const px = (p: Point) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`;
    const hole = occluder.map((p) => px(applyHomography(toBoard, p)));
    const rect = [px({ x: 0, y: 0 }), px({ x: view.w, y: 0 }), px({ x: view.w, y: view.h }), px({ x: 0, y: view.h })];
    // One even-odd polygon: the box, back to its first corner, then the hole.
    return `polygon(evenodd, ${[...rect, rect[0], ...hole, hole[0]].join(', ')})`;
  }

  private clearBoardTransform() {
    const board = this.board;
    if (!board) return;
    board.style.transform = '';
    board.style.clipPath = '';
    board.style.width = '';
    board.style.height = '';
    board.style.removeProperty('--vw');
    board.style.removeProperty('--vh');
    board.style.setProperty('--glare', '0');
    delete board.dataset.screen;
  }

  /** Called by the interior on every rendered frame while it controls the preview. */
  updateBoardPreview(quad: Quad | null, visibility: number, occluder: Point[] | null = null) {
    const board = this.board;
    if (!board) return;
    if (!quad || visibility <= 0.001) {
      if (this.boardShown) {
        gsap.set(board, { autoAlpha: 0 });
        this.boardShown = false;
      }
      return;
    }
    board.dataset.screen = '';
    this.setBoardQuad(quad, this.previewView(window.innerWidth, window.innerHeight), LAPTOP_PUSH.glareOpacity, occluder);
    gsap.set(board, { autoAlpha: visibility });
    this.boardShown = true;
  }

  pushIntoLaptop() {
    const interior = this.interior;
    const board = this.board;
    const quad = interior?.getScreenQuad();
    if (!interior || !board || !quad || this.store.get().state !== 'interior') return;
    if (!this.store.send('PUSH')) return;
    lockScroll(true);
    interior.setPreviewControl(false);

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const from = this.previewView(vw, vh);
    const to: View = { w: vw, h: vh };
    const target = rectQuad(0, 0, vw, vh);
    const centre = quadCentre(quad);
    gsap.set(board, { autoAlpha: 1 });
    // Leaving the screen: from here the page takes the window's own layout (mobile included),
    // and settles into it while it grows.
    delete board.dataset.screen;

    const d = this.reduced ? 0.45 : LAPTOP_PUSH.duration;
    const ease = this.reduced ? 'power1.inOut' : LAPTOP_PUSH.ease;
    const progress = { t: 0 };
    const tl = gsap.timeline({ onComplete: () => this.finishPush() });
    this.tl = tl;
    tl.to(
      progress,
      {
        t: 1,
        duration: d,
        ease,
        onUpdate: () => {
          const t = progress.t;
          // The page grows out of the screen: its viewport widens to the window's as it comes.
          const view: View = { w: lerp(from.w, to.w, t), h: lerp(from.h, to.h, t) };
          this.setBoardQuad(lerpQuad(quad, target, t), view, LAPTOP_PUSH.glareOpacity * (1 - t));
        },
      },
      0,
    );
    if (!this.reduced) {
      tl.to(interior.stage, { scale: LAPTOP_PUSH.roomScale, transformOrigin: `${centre.x}px ${centre.y}px`, duration: d, ease }, 0);
    }
    tl.to(interior.stage, { autoAlpha: 0, duration: d * 0.5, ease: 'power1.in' }, d * 0.5);
  }

  private finishPush() {
    this.tl = null;
    this.clearBoardTransform();
    resetScroll();
    this.store.patch({ interiorScroll: false, boardLive: true });
    if (!this.store.send('PUSHED')) return;
    history.replaceState({ journey: 'board' } satisfies HistoryJourney, '', '#projekt');
    if (this.interior) gsap.set(this.interior.stage, { autoAlpha: 0, scale: 1 });
    this.boardShown = true;
    lockScroll(false);
    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      this.focusBoard();
    });
  }

  private focusBoard() {
    const heading = this.board?.querySelector<HTMLElement>('[data-board-focus]');
    heading?.focus({ preventScroll: true });
  }

  // ───────────────────────────────── Skip to Act 4 ─────────────────────────────────

  skip({ fromHistory = false } = {}) {
    const from = this.store.get().state;
    const board = this.board;
    if (!board || !this.store.send('SKIP')) return;
    this.killTimeline();
    if (from === 'lake' && !fromHistory) history.pushState({ journey: 'board' } satisfies HistoryJourney, '', '#projekt');
    else history.replaceState({ journey: 'board' } satisfies HistoryJourney, '', '#projekt');

    lockScroll(true);
    this.interior?.setPreviewControl(false);
    this.clearBoardTransform();
    resetScroll();
    this.store.patch({ boardLive: true, interiorScroll: false });
    gsap.set(board, { autoAlpha: 0 });

    const tl = gsap.timeline({
      onComplete: () => {
        this.tl = null;
        if (this.lake) gsap.set(this.lake.root, { autoAlpha: 0 });
        if (this.interior) gsap.set(this.interior.stage, { autoAlpha: 0, scale: 1 });
        this.boardShown = true;
        lockScroll(false);
        ScrollTrigger.refresh();
        this.focusBoard();
      },
    });
    this.tl = tl;
    tl.to(board, { autoAlpha: 1, duration: this.reduced ? 0.3 : 0.7, ease: 'power1.inOut' });
  }

  // ───────────────────────────────── Back to the lake ────────────────────────────────

  /** The user's intent to go back ("Vissza a tóhoz", Escape). Keeps the history clean. */
  back() {
    const state = this.store.get().state;
    if (state === 'lake' || state === 'returning') return;
    if ((history.state as HistoryJourney | null)?.journey) history.back();
    else this.startReturn();
  }

  /** Reverses the journey from wherever we are: crossfade out, zoom ×6 → 1, reset scroll. */
  startReturn() {
    const lake = this.lake;
    if (!lake || !this.store.send('BACK')) return;
    this.killTimeline();
    lockScroll(true);
    this.interior?.setPreviewControl(false);

    const reduced = this.reduced;
    const fadeTargets = [this.interior?.stage, this.board].filter(Boolean) as HTMLElement[];
    const lakeFadeIns = [...lake.fadeOnZoom, lake.hotspot];

    gsap.set(lake.root, { autoAlpha: 1 });
    const anchor = this.hotspotCentre();
    gsap.set(lake.zoom, { transformOrigin: `${anchor.x}px ${anchor.y}px`, scale: reduced ? 1 : APPROACH.scale });
    gsap.set(lakeFadeIns, { autoAlpha: 0 });
    const t = lake.closeUpTransform(anchor);
    if (lake.closeUp) {
      if (t && !reduced) gsap.set(lake.closeUp, { x: t.x, y: t.y, transformOrigin: t.origin, scale: t.scale, autoAlpha: 1, '--mask-x': t.originX, '--mask-y': t.originY, '--mask-r': '120%' });
      else gsap.set(lake.closeUp, { autoAlpha: 0 });
    }

    const tl = gsap.timeline({ onComplete: () => this.finishReturn() });
    this.tl = tl;
    tl.to(fadeTargets, { autoAlpha: 0, duration: RETURN.fadeOut, ease: 'power1.out' }, 0);
    const start = RETURN.fadeOut;
    if (reduced) {
      tl.to(lakeFadeIns, { autoAlpha: 1, duration: 0.4, ease: 'none' }, start);
      return;
    }
    const d = RETURN.duration;
    tl.to(lake.zoom, { scale: 1, duration: d, ease: RETURN.ease }, start);
    if (lake.closeUp && t) {
      tl.to(lake.closeUp, { scale: t.scale * APPROACH.closeUpStartScale, '--mask-r': '8%', duration: d * 0.6, ease: 'power2.out' }, start);
      tl.to(lake.closeUp, { autoAlpha: 0, duration: d * 0.45, ease: 'power1.inOut' }, start);
    }
    tl.to(lakeFadeIns, { autoAlpha: 1, duration: d * RETURN.chromeFadeInPortion, ease: 'power1.out' }, start + d * (1 - RETURN.chromeFadeInPortion));
  }

  private finishReturn() {
    this.tl = null;
    const lake = this.lake;
    resetScroll();
    this.clearBoardTransform();
    if (this.board) gsap.set(this.board, { autoAlpha: 0 });
    this.boardShown = false;
    this.store.patch({ interiorScroll: false, boardLive: false });
    if (this.interior) gsap.set(this.interior.stage, { autoAlpha: 0, scale: 1 });
    if (lake) {
      gsap.set(lake.zoom, { clearProps: 'transform,transformOrigin' });
      if (lake.closeUp) gsap.set(lake.closeUp, { autoAlpha: 0 });
      lake.setRippleActive(true);
    }
    this.store.send('RETURNED');
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    lockScroll(false);
    lake?.hotspot.focus({ preventScroll: true });
  }
}
