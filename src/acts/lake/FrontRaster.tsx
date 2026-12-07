import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { HERO } from '../../config';
import { cappedDpr, rasterizeSvg } from '../../lib/rasterize';
import { FrontArt } from './FrontArt';

type Mode = 'capture' | 'raster' | 'live';

/**
 * The procedural foreground, baked into a canvas. The SVG is rendered once off-screen,
 * kept as a detached node and re-drawn only when the artboard size changes.
 * If baking fails, the live SVG is shown instead.
 */
export function FrontRaster({ width, height }: { width: number; height: number }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [mode, setMode] = useState<Mode>('capture');
  const [painted, setPainted] = useState(false);

  // Keep a detached copy of the SVG, then stop rendering it in the page.
  useLayoutEffect(() => {
    if (mode !== 'capture') return;
    const svg = hostRef.current?.querySelector('svg');
    if (!svg) {
      setMode('live');
      return;
    }
    svgRef.current = svg.cloneNode(true) as SVGSVGElement;
    setMode('raster');
  }, [mode]);

  useEffect(() => {
    if (mode !== 'raster') return;
    const svg = svgRef.current;
    const canvas = canvasRef.current;
    if (!svg || !canvas || width < 1 || height < 1) return;
    let cancelled = false;
    const scale = Math.min(cappedDpr(HERO.rasterMaxDpr), HERO.rasterMaxWidth / width);
    const timer = window.setTimeout(
      () => {
        rasterizeSvg(svg, canvas, Math.round(width * scale), Math.round(height * scale))
          .then(() => {
            if (!cancelled) setPainted(true);
          })
          .catch(() => {
            if (!cancelled) setMode('live');
          });
      },
      // First paint at once; later resizes are debounced.
      painted ? 160 : 0,
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // `painted` only picks the delay; it must not re-trigger the bake.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, width, height]);

  if (mode === 'live') return <FrontArt animateRipple={false} />;
  return (
    <>
      {mode === 'capture' ? (
        <div ref={hostRef} hidden>
          <FrontArt animateRipple={false} />
        </div>
      ) : null}
      <canvas ref={canvasRef} className={`front-raster${painted ? ' is-painted' : ''}`} aria-hidden="true" />
    </>
  );
}
