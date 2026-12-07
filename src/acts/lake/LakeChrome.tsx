import type { Ref } from 'react';
import { LAKE } from '../../content';
import { Logo } from '../../ui/Logo';

interface Props {
  ref?: Ref<HTMLDivElement>;
  onEnter(): void;
  onSkip(): void;
}

/** Quiet hero chrome: nav, tagline, scroll hint. The image is the hero. */
export function LakeChrome({ ref, onEnter, onSkip }: Props) {
  return (
    <div ref={ref} className="lake-chrome">
      <header className="lake-nav">
        <a className="lake-nav__logo" href="#" aria-label={LAKE.logoAlt} data-intro onClick={(e) => e.preventDefault()}>
          <Logo />
        </a>
        <nav className="lake-nav__links" aria-label="Fő navigáció">
          <ul>
            {LAKE.nav.map((item) => (
              <li key={item.label} data-intro>
                <a
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    onSkip();
                  }}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <button type="button" className="pill pill--light lake-nav__cta" data-intro onClick={onEnter}>
          {LAKE.cta}
          <span className="pill__arrow" aria-hidden="true">
            →
          </span>
        </button>
      </header>

      <div className="lake-foot">
        <p className="lake-foot__tagline" data-intro>
          {LAKE.tagline}
        </p>
        <div className="lake-foot__row" data-intro>
          <button type="button" className="lake-foot__hint" onClick={onEnter}>
            <span className="lake-foot__mouse" aria-hidden="true">
              <span />
            </span>
            {LAKE.hint}
          </button>
          <button type="button" className="lake-foot__skip" onClick={onSkip}>
            {LAKE.skip} <span aria-hidden="true">↘</span>
          </button>
        </div>
      </div>
    </div>
  );
}
