import { describe, expect, it } from 'vitest';
import { createJourneyStore, transition } from './state';

describe('journey state machine', () => {
  it('walks the full journey forward', () => {
    expect(transition('lake', 'ENTER')).toBe('approaching');
    expect(transition('approaching', 'ARRIVED')).toBe('interior');
    expect(transition('interior', 'PUSH')).toBe('pushingIntoLaptop');
    expect(transition('pushingIntoLaptop', 'PUSHED')).toBe('board');
  });

  it('can always go back to the lake', () => {
    for (const s of ['approaching', 'interior', 'pushingIntoLaptop', 'board'] as const) {
      expect(transition(s, 'BACK')).toBe('returning');
    }
    expect(transition('returning', 'RETURNED')).toBe('lake');
  });

  it('rejects events that make no sense', () => {
    expect(transition('lake', 'BACK')).toBeNull();
    expect(transition('lake', 'PUSH')).toBeNull();
    expect(transition('board', 'ENTER')).toBeNull();
    expect(transition('returning', 'BACK')).toBeNull();
  });

  it('skips straight to the board', () => {
    expect(transition('lake', 'SKIP')).toBe('board');
    expect(transition('interior', 'SKIP')).toBe('board');
  });

  it('store notifies and ignores invalid events', () => {
    const store = createJourneyStore();
    const seen: string[] = [];
    store.subscribe((s) => seen.push(s.state));
    expect(store.send('PUSH')).toBe(false);
    expect(store.send('ENTER')).toBe(true);
    expect(store.get().previous).toBe('lake');
    expect(seen).toEqual(['approaching']);
  });
});
