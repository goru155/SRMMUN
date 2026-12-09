import { animate, createScope, cubicBezier, stagger, type Scope } from 'animejs';
import { useEffect, type RefObject } from 'react';
import type Lenis from 'lenis';

export const EASE_EDITORIAL = cubicBezier(0.22, 1, 0.36, 1);
export const EASE_SURFACE = cubicBezier(0.16, 1, 0.3, 1);

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function createReducedMotionAwareScope(
  rootRef: RefObject<HTMLElement | null>,
): Scope | null {
  if (prefersReducedMotion() || !rootRef.current) {
    return null;
  }
  return createScope({
    root: rootRef,
    mediaQueries: {
      reducedMotion: '(prefers-reduced-motion: reduce)',
    },
  });
}

/**
 * Runs staggered entrance animations for hero elements scoped to a container ref
 * and cleans up cleanly on unmount.
 */
export function useHeroEntrance(
  rootRef: RefObject<HTMLElement | null>,
  selector = '.hero-stagger',
) {
  useEffect(() => {
    if (prefersReducedMotion() || !rootRef.current) return;

    const scope = createScope({ root: rootRef });
    scope.add(() => {
      const targets = rootRef.current?.querySelectorAll(selector);
      if (!targets || targets.length === 0) return;
      animate(targets, {
        translateY: [18, 0],
        opacity: [0, 1],
        duration: 650,
        delay: stagger(80, { start: 80 }),
        ease: EASE_SURFACE,
      });
    });

    return () => {
      scope.revert();
    };
  }, [rootRef, selector]);
}

/**
 * Observes elements inside rootRef and triggers a clean Anime.js reveal once visible.
 */
export function useScrollReveal(
  rootRef: RefObject<HTMLElement | null>,
  selector = '.reveal-item',
  threshold = 0.14,
  refreshKey?: string,
) {
  useEffect(() => {
    if (prefersReducedMotion() || !rootRef.current) return;
    if (typeof IntersectionObserver === 'undefined') return;

    const elements = Array.from(
      rootRef.current.querySelectorAll<HTMLElement>(selector),
    );
    if (elements.length === 0) return;

    const scope = createScope({ root: rootRef });
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const target = entry.target as HTMLElement;
          scope.add(() => {
            animate(target, {
              opacity: [0, 1],
              duration: 680,
              ease: EASE_EDITORIAL,
            });
          });
          observer.unobserve(target);
        });
      },
      { threshold },
    );

    elements.forEach((el) => {
      el.style.opacity = '0';
      observer.observe(el);
    });

    return () => {
      observer.disconnect();
      scope.revert();
    };
  }, [rootRef, selector, threshold, refreshKey]);
}

export function usePageMotion(
  rootRef: RefObject<HTMLElement | null>,
  routeKey: string,
) {
  useEffect(() => {
    if (prefersReducedMotion() || !rootRef.current) return;

    const page = rootRef.current.querySelector<HTMLElement>('.page-route-motion');
    if (!page) return;

    const scope = createScope({ root: rootRef });
    scope.add(() => {
      animate(page, {
        opacity: [0.35, 1],
        duration: 680,
        ease: EASE_EDITORIAL,
      });
    });

    return () => {
      scope.revert();
    };
  }, [rootRef, routeKey]);

  useScrollReveal(
    rootRef,
    '.page-route-motion section:not(:first-of-type)',
    0.05,
    routeKey,
  );
}

export function useLenisScroll(enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const isDesktop =
      window.matchMedia?.('(min-width: 768px) and (hover: hover) and (pointer: fine)')
        .matches ?? false;
    if (!isDesktop || prefersReducedMotion()) return;

    let active = true;
    let frameId = 0;
    let lenis: Lenis | null = null;

    void import('lenis')
      .then(({ default: Lenis }) => {
        if (!active) return;

        lenis = new Lenis({
          autoRaf: false,
          anchors: true,
          lerp: 0.085,
          smoothWheel: true,
          syncTouch: false,
        });

        const raf = (time: number) => {
          lenis?.raf(time);
          frameId = window.requestAnimationFrame(raf);
        };
        frameId = window.requestAnimationFrame(raf);
      })
      .catch((error: unknown) => {
        if (active) {
          console.error('Unable to initialize smooth page scrolling.', error);
        }
      });

    return () => {
      active = false;
      window.cancelAnimationFrame(frameId);
      lenis?.destroy();
    };
  }, [enabled]);
}

export { animate, stagger };
