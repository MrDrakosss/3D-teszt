import { useEffect, useState, useSyncExternalStore } from 'react';
import { Board } from './acts/board/Board';
import { Interior } from './acts/interior/Interior';
import { Lake } from './acts/lake/Lake';
import { Director } from './director';
import { initScroll } from './lib/scroll';
import { BackToLake, SkipLink } from './ui/JourneyUI';

export function App() {
  const [director] = useState(() => new Director());
  const snap = useSyncExternalStore(director.store.subscribe, director.store.get);
  const { state } = snap;

  useEffect(() => {
    initScroll();
    return director.listen();
  }, [director]);

  useEffect(() => {
    document.documentElement.dataset.journey = state;
  }, [state]);

  return (
    <>
      <SkipLink director={director} state={state} />
      <Lake director={director} active={state === 'lake'} />
      <Interior
        director={director}
        trackMounted={snap.interiorScroll}
        scrollActive={state === 'interior' && snap.interiorScroll}
        visible={state === 'approaching' || state === 'interior' || state === 'pushingIntoLaptop' || (state === 'returning' && snap.previous !== 'board')}
      />
      <Board director={director} live={snap.boardLive} loadImages={state !== 'lake'} />
      <BackToLake director={director} state={state} />
    </>
  );
}
