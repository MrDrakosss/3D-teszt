import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { HERO, IMAGE_SPACE, type Point } from '../../config';
import { LAKE } from '../../content';
import type { Director, LakeHandle } from '../../director';
import { assetUrl, hasAsset, responsiveImage } from '../../lib/assets';
import { coverMap, imageToBox, imageYToBox } from '../../lib/coverMap';
import { heroMap, type HeroMap } from '../../lib/heroLayout';
import { isTouchDevice, useReducedMotion } from '../../lib/motion';
import { cappedDpr } from '../../lib/rasterize';
import { gsap } from '../../lib/scroll';
import { BackPlaceholder } from './BackPlaceholder';
import { FrontRaster } from './FrontRaster';
import { LakeChrome } from './LakeChrome';
import './lake.css';

interface Layout {
  vw: number;
  vh: number;
  boxW: number;
  boxH: number;
  map: HeroMap;
  fontSize: number;
  cap: number;
  baseline: number;
  water: number;
  hotspot: Point;
}

const DISPLAY_FONT = '"Outfit Variable", "Outfit", system-ui, sans-serif';

/** Width of the headline per px of font size, measured with the real font. */
function measureTextRatio(text: string): number {
  const span = document.createElement('span');
  span.textContent = text;
  span.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font-family:${DISPLAY_FONT};font-weight:900;font-size:100px;letter-spacing:${HERO.headlineTracking}em;text-transform:uppercase;`;
  document.body.appendChild(span);
  const w = span.getBoundingClientRect().width - HERO.headlineTracking * 100;
  span.remove();
  return w / 100;
}

function computeLayout(vw: number, vh: number, ratio: number): Layout {
  const o = HERO.overscan;
  const boxW = vw + o * 2;
  const boxH = vh + o * 2;
  const map = heroMap(boxW, boxH);
  const portrait = vw < vh;
  const fontSize = (vw * (portrait ? HERO.headlineWidthPortrait : HERO.headlineWidth)) / ratio;
  const cap = fontSize * HERO.capHeightRatio;
  const capImage = cap / map.scale / IMAGE_SPACE.height;
  const baseline = imageYToBox(map, HERO.roofLine + HERO.headlineCover * capImage);
  return {
    vw,
    vh,
    boxW,
    boxH,
    map,
    fontSize,
    cap,
    baseline,
    water: imageYToBox(map, HERO.waterline),
    hotspot: imageToBox(map, HERO.hotspot.x, HERO.hotspot.y),
  };
}

const CLOSE_UP_SIZE = { width: 2400, height: 1800 };

export function Lake({ director, active }: { director: Director; active: boolean }) {
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const hotspotRef = useRef<HTMLButtonElement>(null);
  const closeUpRef = useRef<HTMLDivElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<SVGTextElement>(null);
  const reflectionRef = useRef<HTMLCanvasElement>(null);
  const rippleOn = useRef(true);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [introDone, setIntroDone] = useState(false);

  const hasBack = hasAsset(HERO.backImage);
  const hasFront = hasAsset(HERO.frontImage);
  const hasCloseUp = hasAsset(HERO.closeUpImage);
  const back = responsiveImage(HERO.backImage);
  const closeUp = responsiveImage(HERO.closeUpImage);

  // Layout: measure the word with the real font, then place everything in image space.
  useLayoutEffect(() => {
    let ratio = 0;
    let raf = 0;
    let cancelled = false;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!ratio) ratio = measureTextRatio(LAKE.headline);
        setLayout(computeLayout(window.innerWidth, window.innerHeight, ratio));
      });
    };
    document.fonts
      .load(`900 100px ${DISPLAY_FONT}`)
      .catch(() => undefined)
      .then(() => {
        if (cancelled) return;
        ratio = measureTextRatio(LAKE.headline);
        update();
      });
    window.addEventListener('resize', update);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', update);
    };
  }, []);

  // Intro: the word rises behind the roofs, then its reflection fades in.
  const ready = layout !== null;
  useEffect(() => {
    if (!ready) return;
    const word = wordRef.current;
    const reflection = reflectionRef.current;
    const chrome = chromeRef.current;
    const hotspot = hotspotRef.current;
    if (!word || !reflection || !chrome || !hotspot) return;
    const { intro } = HERO;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: intro.delay, onComplete: () => setIntroDone(true) });
      if (reduced) {
        tl.fromTo([word, chrome], { opacity: 0 }, { opacity: 1, duration: 0.6 });
        tl.fromTo(reflection, { opacity: 0 }, { opacity: HERO.reflectionOpacity, duration: 0.6 }, 0);
        tl.fromTo(hotspot, { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0);
        return;
      }
      tl.fromTo(word, { opacity: 0, y: () => (layout?.cap ?? 100) * intro.rise }, { opacity: 1, y: 0, duration: intro.duration, ease: 'power3.out' });
      tl.fromTo(reflection, { opacity: 0 }, { opacity: HERO.reflectionOpacity, duration: intro.duration, ease: 'power2.out' }, intro.reflectionDelay);
      tl.fromTo(chrome.querySelectorAll('[data-intro]'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1, stagger: 0.06, ease: 'power2.out' }, 0.5);
      tl.fromTo(hotspot, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.8, ease: 'back.out(2)' }, intro.reflectionDelay + 0.4);
    });
    return () => ctx.revert();
    // The intro runs once, when the first layout is known.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, reduced]);

  // Mouse parallax (desktop): back < headline < front, lerped.
  useEffect(() => {
    if (reduced || isTouchDevice() || !active) return;
    const candidates: { el: HTMLElement | null; max: number }[] = [
      { el: backRef.current?.firstElementChild as HTMLElement | null, max: HERO.parallaxMax.back },
      { el: headlineRef.current?.firstElementChild as HTMLElement | null, max: HERO.parallaxMax.headline },
      { el: frontRef.current?.firstElementChild as HTMLElement | null, max: HERO.parallaxMax.front },
    ];
    const layers = candidates.filter((l): l is { el: HTMLElement; max: number } => !!l.el);
    const movers = layers.map(({ el, max }) => ({
      max,
      x: gsap.quickTo(el, 'x', { duration: 1 / (HERO.parallaxLerp * 12), ease: 'power3.out' }),
      y: gsap.quickTo(el, 'y', { duration: 1 / (HERO.parallaxLerp * 12), ease: 'power3.out' }),
    }));
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      movers.forEach((m) => {
        m.x(-nx * m.max);
        m.y(-ny * m.max * 0.5);
      });
    };
    window.addEventListener('pointermove', onMove);
    return () => {
      window.removeEventListener('pointermove', onMove);
      movers.forEach((m) => {
        m.x(0);
        m.y(0);
      });
    };
  }, [reduced, active]);

  // Headline reflection: the word, blurred once into an off-screen canvas, then redrawn in
  // thin horizontal strips shifted by travelling sine waves. Far cheaper than an animated
  // SVG turbulence filter, and it never re-rasterises when the layer moves or zooms.
  useEffect(() => {
    const canvas = reflectionRef.current;
    const word = wordRef.current;
    if (!layout || !canvas || !word) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const r = cappedDpr(HERO.reflectionMaxDpr);
    const cssH = layout.cap * 1.25 + layout.fontSize * 0.08;
    const W = Math.round(layout.boxW * r);
    const H = Math.round(cssH * r);

    const src = document.createElement('canvas');
    src.width = W;
    src.height = H;
    const g = src.getContext('2d');
    if (!g) return;
    g.scale(r, r);
    g.filter = `blur(${HERO.reflectionBlur}px)`;
    g.font = `900 ${layout.fontSize}px ${DISPLAY_FONT}`;
    g.fillStyle = '#fff';
    g.textBaseline = 'alphabetic';
    // Use the SVG headline's own glyph positions, so the reflection matches it exactly.
    const chars = LAKE.headline.toUpperCase();
    const n = Math.min(chars.length, word.getNumberOfChars());
    for (let i = 0; i < n; i++) {
      const p = word.getStartPositionOfChar(i);
      g.fillText(chars[i], p.x, p.y);
    }

    canvas.width = W;
    canvas.height = H;
    const { near, far, wavelength, swell, speed, fps } = HERO.ripple;
    const strip = Math.max(2, Math.round(2 * r));
    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      for (let y = 0; y < H; y += strip) {
        const cssY = y / r;
        // Source top = top of the letters = furthest from the waterline once mirrored.
        const depth = 1 - y / H;
        const amp = near + (far - near) * depth * depth;
        const dx = amp * (0.65 * Math.sin(cssY / (wavelength / (2 * Math.PI)) + t * speed) + 0.35 * Math.sin(cssY / (swell / (2 * Math.PI)) - t * speed * 0.55));
        ctx.drawImage(src, 0, y, W, strip, dx * r, y, W, strip);
      }
    };

    if (reduced) {
      draw(0);
      return;
    }
    let raf = 0;
    let last = -Infinity;
    const frame = 1000 / fps;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!rippleOn.current || document.hidden || now - last < frame) return;
      last = now;
      draw(now / 1000);
    };
    draw(performance.now() / 1000);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [layout, reduced]);

  // Scroll down / swipe up on the lake enters the house.
  useEffect(() => {
    if (!active || !introDone) return;
    let touchY: number | null = null;
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > HERO.enterWheelThreshold) director.enter();
    };
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? null;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchY === null) return;
      if (touchY - (e.touches[0]?.clientY ?? touchY) > HERO.enterSwipeThreshold) {
        touchY = null;
        director.enter();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      const onBody = document.activeElement === document.body || document.activeElement === null;
      if (onBody && (e.key === 'ArrowDown' || e.key === 'PageDown')) director.enter();
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKey);
    };
  }, [active, introDone, director]);

  const closeUpTransform = useCallback((anchor: Point) => {
    if (!hasCloseUp) return null;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const map = coverMap(vw, vh, CLOSE_UP_SIZE.width, CLOSE_UP_SIZE.height);
    const lamp = imageToBox(map, HERO.closeUpFocus.x, HERO.closeUpFocus.y);
    const need = [anchor.x / lamp.x, (vw - anchor.x) / (vw - lamp.x), anchor.y / lamp.y, (vh - anchor.y) / (vh - lamp.y)];
    const scale = Math.max(1.05, ...need.filter(Number.isFinite)) * 1.02;
    return { x: anchor.x - lamp.x, y: anchor.y - lamp.y, origin: `${lamp.x}px ${lamp.y}px`, originX: `${lamp.x}px`, originY: `${lamp.y}px`, scale };
  }, [hasCloseUp]);

  // Register with the director.
  useEffect(() => {
    const root = rootRef.current;
    const zoom = zoomRef.current;
    const hotspot = hotspotRef.current;
    const headline = headlineRef.current;
    const chrome = chromeRef.current;
    if (!root || !zoom || !hotspot || !headline || !chrome) return;
    const handle: LakeHandle = {
      root,
      zoom,
      hotspot,
      fadeOnZoom: [headline, chrome],
      closeUp: closeUpRef.current,
      closeUpTransform,
      setRippleActive: (on) => {
        rippleOn.current = on;
      },
    };
    director.attachLake(handle);
    return () => director.attachLake(null);
  }, [director, closeUpTransform]);

  const o = HERO.overscan;
  const layerStyle = layout ? { left: -o, top: -o, width: layout.boxW, height: layout.boxH } : undefined;
  const artboard = layout
    ? {
        left: layout.map.offsetX,
        top: layout.map.offsetY,
        width: IMAGE_SPACE.width * layout.map.scale,
        height: IMAGE_SPACE.height * layout.map.scale,
      }
    : undefined;

  const wordBox = layout ? { top: layout.baseline - layout.cap * 1.25, height: layout.cap * 1.25 + layout.fontSize * 0.08 } : null;
  const wordX = layout ? layout.boxW / 2 + (HERO.headlineTracking * layout.fontSize) / 2 : 0;
  const textProps = layout
    ? {
        x: wordX,
        y: layout.cap * 1.25,
        fontSize: layout.fontSize,
        letterSpacing: `${HERO.headlineTracking}em`,
        textAnchor: 'middle' as const,
        className: 'headline__text',
      }
    : null;

  return (
    <section
      ref={rootRef}
      className={`lake${layout?.map.letterboxed ? ' lake--letterboxed' : ''}${layout ? ' is-ready' : ''}${active ? ' is-active' : ''}`}
      aria-label="ARDMERE – a tó"
      aria-hidden={!active}
      inert={!active}
      style={{ ['--sky-top' as string]: HERO.skyTopColor, ['--sky' as string]: HERO.skyColor, ['--lake' as string]: HERO.lakeColor }}
    >
      <div ref={zoomRef} className="lake__zoom">
        <div ref={backRef} className="lake__layer lake__back" style={layerStyle}>
          <div className="lake__parallax">
            {artboard ? (
              <div className="lake__artboard" style={artboard}>
                {hasBack ? (
                  <picture>
                    {back.sources.map((s) => (
                      <source key={s.type} type={s.type} srcSet={s.srcSet} sizes={`${Math.round(artboard.width)}px`} />
                    ))}
                    <img src={back.src} srcSet={back.srcSet} sizes={`${Math.round(artboard.width)}px`} alt={LAKE.backAlt} fetchPriority="high" decoding="async" draggable={false} />
                  </picture>
                ) : (
                  <BackPlaceholder />
                )}
              </div>
            ) : null}
          </div>
        </div>

        <div ref={headlineRef} className="lake__layer lake__headline" style={layerStyle}>
          <div className="lake__parallax">
            {layout && wordBox && textProps ? (
              <>
                <svg className="headline" style={{ top: wordBox.top, height: wordBox.height }} width={layout.boxW} height={wordBox.height} role="img" aria-label={LAKE.headline}>
                  <text ref={wordRef} {...textProps}>
                    {LAKE.headline}
                  </text>
                </svg>
                <canvas
                  ref={reflectionRef}
                  className="headline headline--reflection"
                  aria-hidden="true"
                  style={{
                    top: wordBox.top,
                    width: layout.boxW,
                    height: wordBox.height,
                    transformOrigin: `50% ${layout.water - wordBox.top}px`,
                    maskImage: `linear-gradient(to bottom, transparent ${layout.cap * 0.35}px, rgba(0,0,0,0.95) ${layout.cap * 1.25}px)`,
                    WebkitMaskImage: `linear-gradient(to bottom, transparent ${layout.cap * 0.35}px, rgba(0,0,0,0.95) ${layout.cap * 1.25}px)`,
                  }}
                />
              </>
            ) : null}
          </div>
        </div>

        <div ref={frontRef} className="lake__layer lake__front" style={layerStyle}>
          <div className="lake__parallax">
            {artboard ? (
              <div className="lake__artboard" style={artboard}>
                {hasFront ? <img src={assetUrl(HERO.frontImage)} alt={LAKE.frontAlt} decoding="async" draggable={false} /> : <FrontRaster width={artboard.width} height={artboard.height} />}
              </div>
            ) : null}
            <button
              ref={hotspotRef}
              type="button"
              className="hotspot"
              aria-label={LAKE.hotspotLabel}
              style={layout ? { left: layout.hotspot.x, top: layout.hotspot.y } : { visibility: 'hidden' }}
              onClick={() => director.enter()}
            >
              <span className="hotspot__ring" />
              <span className="hotspot__dot" />
            </button>
          </div>
        </div>
      </div>

      {hasCloseUp ? (
        <div ref={closeUpRef} className="lake__closeup" aria-hidden="true">
          <picture>
            {closeUp.sources.map((s) => (
              <source key={s.type} type={s.type} srcSet={s.srcSet} sizes="100vw" />
            ))}
            <img src={closeUp.src} srcSet={closeUp.srcSet} sizes="100vw" alt="" decoding="async" loading="eager" draggable={false} />
          </picture>
        </div>
      ) : null}

      <LakeChrome ref={chromeRef} onEnter={() => director.enter()} onSkip={() => director.skip()} />
    </section>
  );
}
