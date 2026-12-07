import { useCallback, useEffect, useRef, useState } from 'react';
import { PACING, ROOMS } from '../../config';
import { INTERIOR } from '../../content';
import type { Director, InteriorHandle } from '../../director';
import { mapProgress } from '../../lib/pacing';
import { ScrollTrigger } from '../../lib/scroll';
import { chooseSourceKind, createInteriorSource } from '../../interior/pickSource';
import type { InteriorSource } from '../../interior/sources/types';
import { Logo } from '../../ui/Logo';
import { RoomTitle } from './RoomTitle';
import './interior.css';

interface Props {
  director: Director;
  /** The scroll track is mounted (from the approach until the board). */
  trackMounted: boolean;
  /** Scroll drives the camera (state `interior`). */
  scrollActive: boolean;
  /** The stage may be on screen (approaching, interior, pushing, returning). */
  visible: boolean;
}

const ROOMS_DISTANCE = ROOMS.length * PACING.scrollPerRoomVh;
const TOTAL_DISTANCE = ROOMS_DISTANCE + PACING.tailVh;
const PRELOAD_DELAY_MS = 500;

export function Interior({ director, trackMounted, scrollActive, visible }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const sourceRef = useRef<InteriorSource | null>(null);
  const previewControl = useRef(false);
  const pushed = useRef(false);
  const progress = useRef(0);
  const [title, setTitle] = useState({ room: 0, holding: false });
  const [kind, setKind] = useState<string>('');

  const update = useCallback(
    (p: number) => {
      progress.current = p;
      const scrolled = p * TOTAL_DISTANCE;
      const roomsP = Math.min(1, scrolled / ROOMS_DISTANCE);
      const tailP = Math.max(0, (scrolled - ROOMS_DISTANCE) / PACING.tailVh);
      const pacing = mapProgress(roomsP, ROOMS.length, PACING.travel);
      const source = sourceRef.current;
      source?.render(pacing);
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      setTitle((prev) => (prev.room === pacing.room && prev.holding === pacing.holding ? prev : { room: pacing.room, holding: pacing.holding }));
      if (source && previewControl.current) {
        director.updateBoardPreview(source.getScreenQuad(), source.getLaptopVisibility(), source.getScreenOccluder?.() ?? null);
        if (tailP >= PACING.tailTrigger && !pushed.current) {
          pushed.current = true;
          director.pushIntoLaptop();
        }
      }
    },
    [director],
  );

  // Load the interior while the lake is still on screen (one act ahead).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let cancelled = false;
    let mounted: InteriorSource | null = null;
    const start = async () => {
      let source: InteriorSource;
      try {
        source = await createInteriorSource(chooseSourceKind());
        await source.mount(stage);
      } catch {
        source = await createInteriorSource('placeholder');
        await source.mount(stage);
      }
      if (cancelled) {
        source.destroy();
        return;
      }
      mounted = source;
      sourceRef.current = source;
      setKind(source.kind);
      update(progress.current);
    };
    const timer = window.setTimeout(() => void start(), PRELOAD_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      mounted?.destroy();
      sourceRef.current = null;
    };
  }, [update]);

  // Register with the director.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const handle: InteriorHandle = {
      stage,
      reset: () => {
        pushed.current = false;
        update(0);
      },
      getScreenQuad: () => sourceRef.current?.getScreenQuad() ?? null,
      setPreviewControl: (on) => {
        previewControl.current = on;
        if (on) update(progress.current);
      },
    };
    director.attachInterior(handle);
    return () => director.attachInterior(null);
  }, [director, update]);

  // Scroll drives the camera through ScrollTrigger.
  useEffect(() => {
    const spacer = spacerRef.current;
    if (!scrollActive || !spacer) return;
    const trigger = ScrollTrigger.create({
      trigger: spacer,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => update(self.progress),
    });
    return () => trigger.kill();
  }, [scrollActive, update]);

  useEffect(() => {
    sourceRef.current?.setActive(visible);
  }, [visible, kind]);

  useEffect(() => {
    const onResize = () => {
      sourceRef.current?.resize(window.innerWidth, window.innerHeight);
      update(progress.current);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [update]);

  const room = INTERIOR.rooms[title.room];
  const last = title.room === ROOMS.length - 1;

  return (
    <>
      <div ref={stageRef} className="interior-stage" data-source={kind} aria-hidden="true">
        <div className="interior-stage__grade" />
      </div>
      {trackMounted ? <div ref={spacerRef} className="interior-track" style={{ height: `calc(100vh + ${TOTAL_DISTANCE}vh)` }} aria-hidden="true" /> : null}

      <section className={`interior-ui${scrollActive ? ' is-on' : ''}`} aria-label="Bejárás" aria-hidden={!scrollActive} inert={!scrollActive}>
        <div className="interior-ui__crumb">
          <Logo compact />
          <span className="interior-ui__crumb-root">{INTERIOR.breadcrumbRoot}</span>
          <span className="interior-ui__crumb-sep" aria-hidden="true">
            /
          </span>
          <span className="interior-ui__crumb-room" key={room.id}>
            {room.name}
          </span>
        </div>

        {INTERIOR.rooms.map((r, i) => (
          <RoomTitle key={r.id} index={i} total={ROOMS.length} lines={r.titleLines} name={r.name} description={r.description} visible={title.holding && title.room === i} />
        ))}

        <div className={`interior-ui__open${last && title.holding ? ' is-visible' : ''}`}>
          <button type="button" className="pill pill--light" onClick={() => director.pushIntoLaptop()} tabIndex={last && title.holding ? 0 : -1}>
            {INTERIOR.openProject}
            <span className="pill__arrow" aria-hidden="true">
              ↗
            </span>
          </button>
        </div>

        <div className={`interior-ui__hint${title.holding ? ' is-visible' : ''}`} aria-hidden="true">
          <span>{String(title.room + 1).padStart(2, '0')}</span>
          <span className="interior-ui__hint-line" />
          <span>{String(ROOMS.length).padStart(2, '0')}</span>
          <span className="interior-ui__hint-text">{INTERIOR.scrollHint}</span>
        </div>

        <div className="interior-ui__progress" role="progressbar" aria-label={INTERIOR.progressLabel} aria-valuemin={0} aria-valuemax={ROOMS.length} aria-valuenow={title.room + 1}>
          <span ref={progressRef} />
        </div>
        <p className="sr-only" aria-live="polite">
          {title.holding ? `${room.name}: ${room.description}` : ''}
        </p>
      </section>
    </>
  );
}
