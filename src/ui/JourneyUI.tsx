import { INTERIOR, LAKE } from '../content';
import type { Director } from '../director';
import type { JourneyState } from '../state';
import './ui.css';

/** Always-available way out: "Vissza a tóhoz" from every state except the lake itself. */
export function BackToLake({ director, state }: { director: Director; state: JourneyState }) {
  const visible = state !== 'lake' && state !== 'returning';
  return (
    <button type="button" className={`back-to-lake pill${visible ? ' is-visible' : ''}`} onClick={() => director.back()} aria-hidden={!visible} tabIndex={visible ? 0 : -1}>
      <span className="pill__arrow back-to-lake__arrow" aria-hidden="true">
        ←
      </span>
      <span className="back-to-lake__label">{INTERIOR.back}</span>
      <kbd className="back-to-lake__kbd" aria-hidden="true">
        Esc
      </kbd>
    </button>
  );
}

/** "Kihagyás": jumps straight to the project board (visible on keyboard focus). */
export function SkipLink({ director, state }: { director: Director; state: JourneyState }) {
  if (state === 'board' || state === 'pushingIntoLaptop' || state === 'returning') return null;
  return (
    <a
      className="skip-link pill pill--light"
      href="#projekt"
      onClick={(e) => {
        e.preventDefault();
        director.skip();
      }}
    >
      {LAKE.skipLong}
    </a>
  );
}
