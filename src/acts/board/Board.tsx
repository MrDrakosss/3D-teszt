import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { BOARD } from '../../config';
import { BOARD_COPY, BRAND } from '../../content';
import type { Director } from '../../director';
import { hasAsset, responsiveImage } from '../../lib/assets';
import { useReducedMotion } from '../../lib/motion';
import { getLenis } from '../../lib/scroll';
import { Logo } from '../../ui/Logo';
import { Donut, Elevation, FloorPlan, Isometric, LocationMap, Section, SunHoursChart, SunPath } from './drawings';
import { useBoardAnimations } from './useBoardAnimations';
import './board.css';

const fmt = (n: number) => n.toLocaleString('hu-HU');

function Count({ value, suffix = '' }: { value: number; suffix?: string }) {
  return (
    <>
      <span data-count={value}>{fmt(value)}</span>
      {suffix ? <small className="stats__unit">{suffix}</small> : null}
    </>
  );
}

function Photo({ src, alt, load, className, parallax = true, sizes = '40vw' }: { src: string; alt: string; load: boolean; className?: string; parallax?: boolean; sizes?: string }) {
  const img = responsiveImage(src);
  const exists = hasAsset(src);
  return (
    <div className={`photo${className ? ` ${className}` : ''}${exists ? '' : ' photo--placeholder'}`}>
      {exists && load ? (
        <picture>
          {img.sources.map((s) => (
            <source key={s.type} type={s.type} srcSet={s.srcSet} sizes={sizes} />
          ))}
          <img src={img.src} srcSet={img.srcSet} sizes={sizes} alt={alt} loading="lazy" decoding="async" data-parallax={parallax ? '' : undefined} />
        </picture>
      ) : (
        <span className="sr-only">{alt}</span>
      )}
    </div>
  );
}

function PanelHead({ id, index, label, title, lead }: { id: string; index: string; label: string; title: string; lead: string }) {
  return (
    <header className="panel__head">
      <p className="label">
        <span className="panel__index">{index}</span>
        <span className="panel__rule" />
        {label}
      </p>
      <h2 className="panel__title" id={`${id}-title`}>
        {title}
      </h2>
      <p className="panel__lead">{lead}</p>
    </header>
  );
}

function Panel({ id, tone, index, width, children }: { id: string; tone: 'light' | 'taupe'; index: number; width: number; children: ReactNode }) {
  return (
    <article id={id} className={`panel panel--${tone}`} data-panel={index} style={{ '--panel-w': `calc(${width} * var(--vw))` } as CSSProperties} aria-labelledby={`${id}-title`}>
      <div className="panel__inner">{children}</div>
    </article>
  );
}

interface Props {
  director: Director;
  /** The board is the page (otherwise it is the live preview on the laptop screen). */
  live: boolean;
  /** Load images (one act ahead: from the approach on). */
  loadImages: boolean;
}

export function Board({ director, live, loadImages }: Props) {
  const rootRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const { panels, hero, footer } = BOARD_COPY;
  const heroImg = responsiveImage('lantern/hero.jpg');
  const slantK = Math.tan((BOARD.slantDeg * Math.PI) / 180);

  useEffect(() => {
    director.attachBoard(rootRef.current);
    return () => director.attachBoard(null);
  }, [director]);

  const { scrollToPanel } = useBoardAnimations(rootRef, live, reduced, setActive);

  const goTo = useCallback(
    (index: number) => {
      scrollToPanel(index);
    },
    [scrollToPanel],
  );

  return (
    <main
      ref={rootRef}
      id="projekt"
      className={`board ${live ? 'is-live' : 'is-preview'}`}
      aria-hidden={!live}
      inert={!live}
      style={{ '--slant-k': slantK.toFixed(5) } as CSSProperties}
    >
      {/* ───────── Hero ───────── */}
      <header className="board-hero">
        <div className="board-hero__media">
          {hasAsset('lantern/hero.jpg') && loadImages ? (
            <picture>
              {heroImg.sources.map((s) => (
                <source key={s.type} type={s.type} srcSet={s.srcSet} sizes="100vw" />
              ))}
              <img src={heroImg.src} srcSet={heroImg.srcSet} sizes="100vw" alt={hero.alt} decoding="async" />
            </picture>
          ) : null}
        </div>
        <div className="board-hero__shade" />

        <nav className="board-nav" aria-label="Projekt navigáció">
          <a
            className="board-nav__brand"
            href="#projekt"
            onClick={(e) => {
              e.preventDefault();
              getLenis()?.scrollTo(0);
            }}
          >
            <Logo />
            <span className="board-nav__project">{BRAND.project}</span>
          </a>
          <ul className="board-nav__links">
            {BOARD_COPY.nav.map((item, i) => (
              <li key={item.target}>
                <a
                  href={`#${item.target}`}
                  className={live && active === i ? 'is-active' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    goTo(i);
                  }}
                >
                  <span className="board-nav__num">0{i + 1}</span>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="board-hero__title">
          <p className="label label--light">{hero.kicker}</p>
          <h1 tabIndex={-1} data-board-focus>
            {BRAND.projectLines.map((line) => (
              <span key={line} className="board-hero__line">
                {line}
              </span>
            ))}
          </h1>
          <dl className="board-hero__specs">
            {hero.specs.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <ul className="board-hero__figures">
          {hero.figures.map((f) => (
            <li key={f.label}>
              <strong>
                {fmt(f.value)}
                <small>{f.suffix}</small>
              </strong>
              <span>{f.label}</span>
            </li>
          ))}
        </ul>

        <button type="button" className="board-hero__panel" onClick={() => goTo(0)} aria-label={`${hero.panelLabel} – ${hero.scrollCue}`}>
          <span className="board-hero__panel-num">01</span>
          <span className="board-hero__panel-label">{hero.panelLabel}</span>
          <span className="board-hero__panel-cue" aria-hidden="true">
            {hero.scrollCue} ↓
          </span>
        </button>
      </header>

      {/* ───────── Horizontal board ───────── */}
      <section className="board-strip" aria-label="Építészeti tábla">
        <div className="board-strip__chrome" aria-hidden="true">
          <div className="board-strip__progress">
            <span data-strip-progress />
          </div>
          <ol className="board-strip__labels">
            {BOARD_COPY.nav.map((item, i) => (
              <li key={item.target} className={active === i ? 'is-active' : undefined}>
                <span>0{i + 1}</span> {item.label}
              </li>
            ))}
          </ol>
        </div>

        <div className="board-strip__track" data-strip-track>
          <Panel id="panel-analysis" tone="light" index={0} width={BOARD.panelWidthVw[0]}>
            <div className="grid grid--analysis">
              <div className="cell cell--head">
                <PanelHead id="panel-analysis" {...panels.analysis} />
              </div>
              <figure className="cell cell--map">
                <LocationMap />
                <figcaption className="caption">{panels.analysis.mapCaption}</figcaption>
              </figure>
              <div className="cell cell--stats">
                <dl className="stats">
                  {panels.analysis.stats.map((s) => (
                    <div key={s.label}>
                      <dt>{s.label}</dt>
                      <dd>
                        <Count value={s.value} suffix={s.suffix} />
                      </dd>
                    </div>
                  ))}
                </dl>
                <SunHoursChart data={panels.analysis.chart} labels={panels.analysis.months} title={panels.analysis.chartTitle} />
              </div>
            </div>
          </Panel>

          <Panel id="panel-idea" tone="taupe" index={1} width={BOARD.panelWidthVw[1]}>
            <div className="grid grid--idea">
              <div className="cell cell--head">
                <PanelHead id="panel-idea" {...panels.idea} />
                <ol className="principles">
                  {panels.idea.principles.map(([t, d], i) => (
                    <li key={t}>
                      <span className="principles__num">0{i + 1}</span>
                      <strong>{t}</strong>
                      <span>{d}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <figure className="cell cell--elevation">
                <Elevation />
                <figcaption className="caption">{panels.idea.drawingCaption}</figcaption>
              </figure>
            </div>
          </Panel>

          <Panel id="panel-function" tone="light" index={2} width={BOARD.panelWidthVw[2]}>
            <div className="grid grid--function">
              <div className="cell cell--head">
                <PanelHead id="panel-function" {...panels.function} />
              </div>
              <figure className="cell cell--plan">
                <FloorPlan />
                <figcaption className="caption">{panels.function.planCaption}</figcaption>
              </figure>
              <div className="cell cell--donut">
                <Donut items={panels.function.usage} caption={panels.function.donutCaption} />
              </div>
              <ul className="cell cell--swatches swatches" aria-label="Anyagpaletta">
                {panels.function.materials.map((m) => (
                  <li key={m.name}>
                    <span className="swatches__chip" style={{ background: m.color }} />
                    <span>{m.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>

          <Panel id="panel-interior" tone="taupe" index={3} width={BOARD.panelWidthVw[3]}>
            <div className="grid grid--interior">
              <div className="cell cell--head">
                <PanelHead id="panel-interior" {...panels.interior} />
                <blockquote className="quote">{panels.interior.quote}</blockquote>
              </div>
              <div className="cell cell--stack">
                {panels.interior.photos.map((p) => (
                  <Photo key={p.src} src={p.src} alt={p.alt} load={loadImages} sizes="(max-width: 820px) 90vw, 30vw" />
                ))}
              </div>
              <figure className="cell cell--iso">
                <Isometric />
                <figcaption className="caption">{panels.interior.isoCaption}</figcaption>
              </figure>
            </div>
          </Panel>

          <Panel id="panel-environment" tone="light" index={4} width={BOARD.panelWidthVw[4]}>
            <div className="grid grid--environment">
              <div className="cell cell--head">
                <PanelHead id="panel-environment" {...panels.environment} />
                <dl className="stats stats--row">
                  {panels.environment.stats.map((s) => (
                    <div key={s.label}>
                      <dt>{s.label}</dt>
                      <dd>
                        <Count value={s.value} suffix={s.suffix} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
              <figure className="cell cell--section">
                <Section />
                <figcaption className="caption">{panels.environment.sectionCaption}</figcaption>
              </figure>
              <figure className="cell cell--sun">
                <SunPath />
                <figcaption className="caption">{panels.environment.sunCaption}</figcaption>
              </figure>
              <div className="cell cell--circle">
                <Photo src="lantern/exterior.jpg" alt={panels.environment.photoAlt} load={loadImages} className="photo--circle" sizes="(max-width: 820px) 70vw, 24vw" />
              </div>
            </div>
          </Panel>
        </div>
      </section>

      {/* ───────── Contact ───────── */}
      <footer className="board-footer" id="kapcsolat">
        <div className="board-footer__inner">
          <p className="label label--light">{footer.kicker}</p>
          <h2 className="board-footer__title">{footer.title}</h2>
          <div className="board-footer__row">
            <a className="pill pill--light board-footer__cta" href={`mailto:${footer.email}`}>
              {footer.cta}
              <span className="pill__arrow" aria-hidden="true">
                →
              </span>
            </a>
            <address className="board-footer__contact">
              <a href={`mailto:${footer.email}`}>{footer.email}</a>
              <a href={`tel:${footer.phone.replace(/\s/g, '')}`}>{footer.phone}</a>
              <span>{footer.address}</span>
            </address>
          </div>
          <div className="board-footer__base">
            <span>{footer.legal}</span>
            <span>{footer.credits}</span>
            <button type="button" className="board-footer__top" onClick={() => getLenis()?.scrollTo(0)}>
              {footer.backToTop} ↑
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}
