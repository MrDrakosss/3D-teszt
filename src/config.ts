/**
 * Every tunable of the experience lives here: asset paths, timings, magic numbers, colours.
 * Positions inside images are fractions (0–1) of the image's width/height ("image space").
 */

export interface Point {
  x: number;
  y: number;
}

/** A quadrilateral in clockwise order: top-left, top-right, bottom-right, bottom-left. */
export type Quad = [Point, Point, Point, Point];

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface CameraFrame {
  /** Zoom relative to a cover-fit image (>= 1). */
  zoom: number;
  /** Zoom on portrait viewports, where the image is cropped much harder. */
  zoomPortrait?: number;
  /** Image-space point the camera centres on (clamped so the image always covers the viewport). */
  x: number;
  y: number;
}

export interface RoomConfig {
  id: string;
  /** Wide render for ImageDollySource. */
  image: string;
  start: CameraFrame;
  hold: CameraFrame;
  /** Doorway the camera pushes into when it leaves this room (ImageDollySource). */
  doorway?: Rect;
  /** Laptop screen, only on the last room (ImageDollySource). */
  laptopQuad?: Quad;
  /**
   * Outline of whatever stands in front of the laptop screen in the photo (0–1 image
   * coordinates). The live preview is cut out there, so it sits behind it.
   */
  laptopOccluder?: Point[];
}

/** The hero artwork is authored in a 1920×1080 image space. */
export const IMAGE_SPACE = { width: 1920, height: 1080 } as const;

export const HERO = {
  backImage: 'hero/back.jpg',
  /** Optional photographic front plate with a transparent sky. Without it the SVG front layer is used. */
  frontImage: 'hero/front.png',
  closeUpImage: 'hero/house-close.jpg',
  /** Lamp next to the door in house-close.jpg, the anchor of the close-up crossfade. */
  closeUpFocus: { x: 0.556, y: 0.462 },
  /** Image-space y of the main roof ridges of the front layer. */
  roofLine: 0.462,
  /** Fraction of the letters' cap height that sits below the roof line (hidden by the roofs). */
  headlineCover: 0.33,
  /** Headline width as a fraction of the viewport width. */
  headlineWidth: 0.94,
  headlineWidthPortrait: 0.92,
  headlineTracking: -0.035,
  /** Cap height of the display font, as a fraction of the font size (Outfit: 700/1000). */
  capHeightRatio: 0.7,
  /**
   * Portrait art direction: the hero never shows less than this many image px of width, so
   * the houses stay wide enough to sit in front of the word. Above and below the plate the sky
   * and lake are extended with matching colours.
   */
  minVisibleWidth: 1000,
  /** Vertical position (fraction of the viewport) of the plate's centre when it is letterboxed. */
  letterboxCenterY: 0.47,
  skyTopColor: '#1a3150',
  skyColor: '#254369',
  lakeColor: '#000207',
  /** Image-space y of the waterline the reflection mirrors around. */
  waterline: 0.648,
  /** The lantern by the central house's entrance. */
  hotspot: { x: 0.5469, y: 0.6 },
  reflectionOpacity: 0.35,
  reflectionBlur: 2,
  /**
   * Water ripple on the headline reflection (canvas strips shifted sideways).
   * Amplitudes are CSS px: `near` at the waterline, `far` at the deepest point.
   */
  ripple: { near: 1.5, far: 9, wavelength: 70, swell: 260, speed: 1.6, fps: 30 },
  /** Canvas resolution cap for the reflection. */
  reflectionMaxDpr: 1.5,
  /** The procedural foreground is baked into a canvas at most this dense / this wide. */
  rasterMaxDpr: 2,
  rasterMaxWidth: 4096,
  /** Extra px each hero layer extends past the viewport, so parallax never shows an edge. */
  overscan: 32,
  parallaxMax: { back: 6, headline: 12, front: 20 },
  parallaxLerp: 0.07,
  intro: { delay: 0.25, rise: 0.08, duration: 1.6, reflectionDelay: 0.9 },
  /** Wheel delta / swipe distance that counts as "scroll to enter". */
  enterWheelThreshold: 40,
  enterSwipeThreshold: 60,
} as const;

export const APPROACH = {
  duration: 1.2,
  scale: 6,
  ease: 'power2.in',
  /** Headline and nav fade out within this portion of the zoom. */
  chromeFadePortion: 0.4,
  /** Portion of the zoom during which the close-up photo crossfades in. */
  closeUpWindow: [0.32, 0.8] as [number, number],
  /** Scale of the close-up photo when it starts fading in, relative to its final scale. */
  closeUpStartScale: 0.5,
  crossfade: 0.4,
  reducedMotionFade: 0.5,
} as const;

export const RETURN = {
  fadeOut: 0.4,
  duration: 1.2,
  ease: 'power2.out',
  chromeFadeInPortion: 0.4,
} as const;

export const PACING = {
  /** Travel share of each room segment; the rest is a hold where the camera does not move. */
  travel: 0.7,
  /** Scroll distance per room, in viewport heights. */
  scrollPerRoomVh: 160,
  /** Extra scroll after the last hold; crossing tailTrigger of it pushes into the laptop. */
  tailVh: 80,
  tailTrigger: 0.55,
  /** Share of a travel spent pushing into the doorway before the next room takes over. */
  doorwayPortion: 0.55,
  /** Crossfade window (inside the travel) between two rooms. */
  crossfade: [0.42, 0.62] as [number, number],
  /** Reduced motion: short crossfade, no camera moves. */
  reducedCrossfade: [0.45, 0.55] as [number, number],
  doorwayMaxZoom: 4.2,
  /** Overlay drift relative to the image, for slight multi-layer parallax. */
  overlayParallax: 0.18,
} as const;

export const LAPTOP_PUSH = {
  duration: 1.0,
  ease: 'power3.inOut',
  roomScale: 1.7,
  /** Physical aspect ratio of the laptop display; the page is laid out at it on the screen. */
  screenAspect: 1.54,
  /** On the screen the page always gets at least this wide a (desktop) viewport. */
  minScreenWidth: 1280,
  /** Glass glare over the live page while it sits inside the laptop. */
  glareOpacity: 0.22,
} as const;

export const ROOMS: RoomConfig[] = [
  {
    id: 'entrance',
    image: 'interior/rooms/entrance.jpg',
    start: { zoom: 1.45, x: 0.46, y: 0.52 },
    hold: { zoom: 1.04, zoomPortrait: 1, x: 0.5, y: 0.5 },
    doorway: { x0: 0.7, y0: 0.17, x1: 0.765, y1: 0.63 },
  },
  {
    id: 'great-room',
    image: 'interior/rooms/great-room.jpg',
    start: { zoom: 1.4, x: 0.52, y: 0.5 },
    hold: { zoom: 1.03, zoomPortrait: 1, x: 0.55, y: 0.52 },
    doorway: { x0: 0.27, y0: 0.31, x1: 0.335, y1: 0.52 },
  },
  {
    id: 'kitchen',
    image: 'interior/rooms/kitchen.jpg',
    start: { zoom: 1.4, x: 0.46, y: 0.52 },
    hold: { zoom: 1.03, zoomPortrait: 1, x: 0.5, y: 0.52 },
    doorway: { x0: 0.35, y0: 0.27, x1: 0.43, y1: 0.47 },
  },
  {
    id: 'study',
    image: 'interior/rooms/study.jpg',
    start: { zoom: 1.5, x: 0.46, y: 0.42 },
    hold: { zoom: 1.12, zoomPortrait: 1, x: 0.466, y: 0.38 },
    laptopQuad: [
      { x: 0.3685, y: 0.115 },
      { x: 0.568, y: 0.1985 },
      { x: 0.5605, y: 0.579 },
      { x: 0.3655, y: 0.451 },
    ],
    // The coffee mug: its rim and handle hide the screen's bottom-right corner.
    laptopOccluder: [
      { x: 0.5613, y: 0.4962 },
      { x: 0.5625, y: 0.4839 },
      { x: 0.5666, y: 0.4743 },
      { x: 0.5750, y: 0.4675 },
      { x: 0.5853, y: 0.4641 },
      { x: 0.6125, y: 0.4627 },
      { x: 0.6562, y: 0.4627 },
      { x: 0.6562, y: 0.7529 },
      { x: 0.5491, y: 0.7529 },
      { x: 0.5491, y: 0.6023 },
      { x: 0.5494, y: 0.5838 },
      { x: 0.5509, y: 0.5661 },
      { x: 0.5531, y: 0.5544 },
      { x: 0.5563, y: 0.5455 },
      { x: 0.5616, y: 0.5407 },
    ],
  },
];

export const VIDEO = {
  path: 'interior/walkthrough.mp4',
  /** Video time (s) of each room's hold frame, one per room. */
  holdTimes: [2, 7, 12, 17],
  /** Laptop screen in the last video frame. */
  laptopQuad: [
    { x: 0.37, y: 0.2 },
    { x: 0.63, y: 0.2 },
    { x: 0.63, y: 0.52 },
    { x: 0.37, y: 0.52 },
  ] as Quad,
  /** Extracted frames (frame-0001.jpg …) used when seeking the video stutters. */
  framesDir: 'interior/frames/',
  framesPerSecond: 24,
  /** Average seek latency (ms) above which the frame sequence takes over. */
  stutterMs: 120,
} as const;

export const THREE_SOURCE = {
  modelPath: 'interior/house.glb',
  splatPath: 'interior/house.spz',
  dprCap: 2,
  fov: 55,
  /** Name of the mesh whose four corners are the laptop display in a custom model. */
  screenMeshName: 'laptop_screen',
} as const;

export const BOARD = {
  slantDeg: 13,
  mobileBreakpoint: 820,
  /** Horizontal panel width in viewport widths. */
  panelWidthVw: [118, 104, 128, 112, 124],
  countUpDuration: 1.6,
  drawDuration: 1.8,
  imageParallax: 8,
  scrub: 0.8,
} as const;

export const COLORS = {
  ink: '#0b1016',
  night: '#0d141c',
  offWhite: '#F3F1EC',
  taupe: '#8C6F58',
  taupeDark: '#6f5644',
  glow: '#ffb766',
  line: '#1d1b19',
} as const;

/** Allows `?source=video|images|three|placeholder` to force an interior source (debugging). */
export const SOURCE_OVERRIDE_PARAM = 'source';
