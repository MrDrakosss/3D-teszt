import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';
import { BOARD } from '../../config';
import { gsap, getLenis, ScrollTrigger } from '../../lib/scroll';

const fmt = (n: number) => n.toLocaleString('hu-HU');

interface StripState {
  horizontal: boolean;
  trigger: ScrollTrigger | null;
}

/**
 * Act 4 motion: the pinned horizontal strip (vertical scroll drives x), stroke drawings,
 * count-ups, bar/donut charts and inner image parallax. Only runs while the board is the
 * live page; on narrow screens the strip stacks vertically.
 */
export function useBoardAnimations(rootRef: RefObject<HTMLElement | null>, live: boolean, reduced: boolean, setActive: (i: number) => void) {
  const strip = useRef<StripState>({ horizontal: false, trigger: null });

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !live) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          wide: `(min-width: ${BOARD.mobileBreakpoint + 1}px)`,
          narrow: `(max-width: ${BOARD.mobileBreakpoint}px)`,
        },
        (context) => {
          const wide = !!context.conditions?.wide;
          const section = root.querySelector<HTMLElement>('.board-strip');
          const track = root.querySelector<HTMLElement>('[data-strip-track]');
          const bar = root.querySelector<HTMLElement>('[data-strip-progress]');
          if (!section || !track || !bar) return;
          const panels = gsap.utils.toArray<HTMLElement>('.panel', root);
          let containerAnimation: gsap.core.Tween | undefined;

          if (wide) {
            const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
            const tween = gsap.to(track, {
              x: () => -distance(),
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top top',
                end: () => `+=${distance()}`,
                pin: true,
                scrub: reduced ? true : BOARD.scrub,
                invalidateOnRefresh: true,
                anticipatePin: 1,
                onUpdate: (self) => {
                  bar.style.transform = `scaleX(${self.progress.toFixed(4)})`;
                },
              },
            });
            containerAnimation = tween;
            strip.current = { horizontal: true, trigger: tween.scrollTrigger ?? null };
          } else {
            const trigger = ScrollTrigger.create({
              trigger: section,
              start: 'top top',
              end: 'bottom bottom',
              onUpdate: (self) => {
                bar.style.transform = `scaleX(${self.progress.toFixed(4)})`;
              },
            });
            strip.current = { horizontal: false, trigger };
          }

          panels.forEach((panel, i) => {
            ScrollTrigger.create({
              trigger: panel,
              containerAnimation,
              start: wide ? 'left 55%' : 'top 55%',
              end: wide ? 'right 55%' : 'bottom 55%',
              onToggle: (self) => {
                if (self.isActive) setActive(i);
              },
            });

            if (reduced) return;
            const enter: ScrollTrigger.Vars = {
              trigger: panel,
              containerAnimation,
              start: wide ? 'left 78%' : 'top 78%',
              toggleActions: 'play none none none',
            };

            gsap.from(panel.querySelectorAll('.cell'), { autoAlpha: 0, y: 28, duration: 1.1, stagger: 0.09, ease: 'power3.out', scrollTrigger: enter });

            const draws = panel.querySelectorAll('.draw:not([stroke-dasharray])');
            if (draws.length) {
              gsap.fromTo(draws, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: BOARD.drawDuration, stagger: 0.018, ease: 'power2.inOut', scrollTrigger: enter });
            }
            const dashed = panel.querySelectorAll('.draw[stroke-dasharray], .sun-dot, .drawing__text');
            if (dashed.length) gsap.from(dashed, { autoAlpha: 0, duration: 0.9, stagger: 0.04, delay: 0.6, scrollTrigger: enter });

            panel.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
              const end = Number(el.dataset.count);
              const counter = { v: 0 };
              el.textContent = fmt(0);
              gsap.to(counter, {
                v: end,
                duration: BOARD.countUpDuration,
                ease: 'power2.out',
                scrollTrigger: enter,
                onUpdate: () => {
                  el.textContent = fmt(Math.round(counter.v));
                },
              });
            });

            const bars = panel.querySelectorAll('.chart__bar');
            if (bars.length) gsap.from(bars, { scaleY: 0, transformOrigin: '50% 100%', duration: 1, stagger: 0.04, ease: 'power3.out', scrollTrigger: enter });

            panel.querySelectorAll<SVGCircleElement>('.donut__seg').forEach((seg, k) => {
              const len = Number(seg.dataset.len);
              gsap.fromTo(seg, { strokeDasharray: '0 100' }, { strokeDasharray: `${len} ${100 - len}`, duration: 1.2, delay: 0.2 + k * 0.12, ease: 'power3.out', scrollTrigger: enter });
            });

            panel.querySelectorAll<HTMLImageElement>('img[data-parallax]').forEach((img) => {
              const p = BOARD.imageParallax;
              gsap.fromTo(
                img,
                wide ? { xPercent: -p, scale: 1.2 } : { yPercent: -p, scale: 1.2 },
                {
                  ...(wide ? { xPercent: p } : { yPercent: p }),
                  scale: 1.2,
                  ease: 'none',
                  scrollTrigger: {
                    trigger: img.closest('.photo') ?? img,
                    containerAnimation,
                    start: wide ? 'left right' : 'top bottom',
                    end: wide ? 'right left' : 'bottom top',
                    scrub: true,
                  },
                },
              );
            });
          });

          return () => {
            strip.current = { horizontal: false, trigger: null };
          };
        },
      );
    }, root);
    const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => {
      cancelAnimationFrame(raf);
      ctx.revert();
    };
  }, [rootRef, live, reduced, setActive]);

  const scrollToPanel = useCallback(
    (index: number) => {
      const root = rootRef.current;
      const lenis = getLenis();
      const panel = root?.querySelectorAll<HTMLElement>('.panel')[index];
      if (!root || !panel || !lenis) return;
      const { horizontal, trigger } = strip.current;
      if (horizontal && trigger) {
        const track = panel.parentElement!;
        const distance = Math.max(0, track.scrollWidth - window.innerWidth);
        lenis.scrollTo(trigger.start + Math.min(panel.offsetLeft, distance) + 2);
      } else {
        lenis.scrollTo(panel, { offset: 0 });
      }
    },
    [rootRef],
  );

  return { scrollToPanel };
}
