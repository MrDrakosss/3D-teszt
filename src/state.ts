/**
 * The journey as an explicit state machine:
 * lake → approaching → interior → pushingIntoLaptop → board, plus `returning` (→ lake) from
 * every state, and `SKIP` straight to the board.
 */

export type JourneyState = 'lake' | 'approaching' | 'interior' | 'pushingIntoLaptop' | 'board' | 'returning';

export type JourneyEvent = 'ENTER' | 'ARRIVED' | 'PUSH' | 'PUSHED' | 'BACK' | 'RETURNED' | 'SKIP';

const TRANSITIONS: Record<JourneyState, Partial<Record<JourneyEvent, JourneyState>>> = {
  lake: { ENTER: 'approaching', SKIP: 'board' },
  approaching: { ARRIVED: 'interior', BACK: 'returning', SKIP: 'board' },
  interior: { PUSH: 'pushingIntoLaptop', BACK: 'returning', SKIP: 'board' },
  pushingIntoLaptop: { PUSHED: 'board', BACK: 'returning' },
  board: { BACK: 'returning' },
  returning: { RETURNED: 'lake' },
};

/** Pure transition function: the next state, or null when the event is not allowed. */
export function transition(state: JourneyState, event: JourneyEvent): JourneyState | null {
  return TRANSITIONS[state][event] ?? null;
}

export interface JourneySnapshot {
  state: JourneyState;
  /** State the current one was entered from. */
  previous: JourneyState | null;
  /** The board page is a live, scrollable page (otherwise it is the laptop preview). */
  boardLive: boolean;
  /** The interior scroll track is mounted. */
  interiorScroll: boolean;
}

type Listener = (snapshot: JourneySnapshot) => void;

export function createJourneyStore(initial: JourneyState = 'lake') {
  let snapshot: JourneySnapshot = {
    state: initial,
    previous: null,
    boardLive: initial === 'board',
    interiorScroll: false,
  };
  const listeners = new Set<Listener>();
  const emit = () => listeners.forEach((l) => l(snapshot));

  return {
    get: () => snapshot,
    /** Applies an event; returns false (and changes nothing) when it is not allowed. */
    send(event: JourneyEvent): boolean {
      const next = transition(snapshot.state, event);
      if (!next) return false;
      snapshot = { ...snapshot, state: next, previous: snapshot.state };
      emit();
      return true;
    },
    patch(partial: Partial<Pick<JourneySnapshot, 'boardLive' | 'interiorScroll'>>) {
      snapshot = { ...snapshot, ...partial };
      emit();
    },
    subscribe(listener: Listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type JourneyStore = ReturnType<typeof createJourneyStore>;
