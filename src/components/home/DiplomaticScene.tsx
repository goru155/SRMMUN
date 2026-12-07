<<<<<<< HEAD
import { useEffect, useRef, useState, type RefObject } from 'react';
import { prefersReducedMotion } from '@/animations/motion';
import type { DiplomaticGlobeFrame } from './createDiplomaticGlobe';

function GlobeFallback() {
  return (
    <svg
      className="diplomatic-scene-fallback"
      viewBox="0 0 320 320"
      role="img"
      aria-label="Illustration of a navy diplomatic globe with gold orbital lines"
    >
      <defs>
        <radialGradient id="globe-surface" cx="35%" cy="28%">
          <stop offset="0%" stopColor="#354860" />
          <stop offset="100%" stopColor="#071D33" />
        </radialGradient>
        <clipPath id="globe-clip">
          <circle cx="160" cy="160" r="96" />
        </clipPath>
      </defs>
      <ellipse
        cx="160"
        cy="160"
        rx="143"
        ry="47"
        fill="none"
        stroke="#C5A052"
        strokeOpacity=".72"
        strokeWidth="1.2"
        transform="rotate(-24 160 160)"
      />
      <ellipse
        cx="160"
        cy="160"
        rx="127"
        ry="38"
        fill="none"
        stroke="#C5A052"
        strokeOpacity=".46"
        strokeWidth="1"
        transform="rotate(58 160 160)"
      />
      <circle cx="160" cy="160" r="96" fill="url(#globe-surface)" />
      <g
        clipPath="url(#globe-clip)"
        fill="none"
        stroke="#C5A052"
        strokeOpacity=".48"
        strokeWidth="1"
      >
        <ellipse cx="160" cy="160" rx="38" ry="96" />
        <ellipse cx="160" cy="160" rx="68" ry="96" />
        <ellipse cx="160" cy="160" rx="96" ry="32" />
        <ellipse cx="160" cy="160" rx="96" ry="64" />
        <path d="M92 124 105 109 121 104 131 112 129 127 119 136 111 151 99 148 94 139Z" />
        <path d="m138 159 14-8 17 4 9 13-6 15-12 9-7 23-10 15-8-17 1-20-9-17Z" />
        <path d="m176 112 16-9 22 5 9 13-8 12-15 4-10 13-12-5-8-14Z" />
        <path d="m193 156 14-8 18 6 8 15-13 12-15-2-9-10Z" />
      </g>
      <circle cx="160" cy="160" r="96" fill="none" stroke="#C5A052" strokeOpacity=".62" />
    </svg>
  );
}

function smoothstep(value: number): number {
  const clamped = Math.max(0, Math.min(1, value));
  return clamped * clamped * (3 - 2 * clamped);
}

function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

function getTargetDiameter(width: number): number {
  if (width >= 1440) return Math.min(980, width * 0.52);
  if (width >= 1024) return Math.max(650, Math.min(800, width * 0.52));
  return width * 0.58;
}

export function DiplomaticScene({
  rootRef,
}: {
  rootRef: RefObject<HTMLDivElement | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglReady, setWebglReady] = useState(false);
  const [motionAllowed, setMotionAllowed] = useState(false);

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktopPointer = window.matchMedia(
      '(min-width: 768px) and (hover: hover) and (pointer: fine)',
    );
    const updateMotion = () => {
      setMotionAllowed(desktopPointer.matches && !motionPreference.matches);
    };

    updateMotion();
    motionPreference.addEventListener('change', updateMotion);
    desktopPointer.addEventListener('change', updateMotion);
    return () => {
      motionPreference.removeEventListener('change', updateMotion);
      desktopPointer.removeEventListener('change', updateMotion);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const hero = root?.querySelector<HTMLElement>('#hero');
    const canvas = canvasRef.current;

    if (!motionAllowed) {
      setWebglReady(false);
      return;
    }
    if (!hero || !canvas || prefersReducedMotion()) return;

    const heroDocumentTop = hero.getBoundingClientRect().top + window.scrollY;
    let disposed = false;
    let frameId = 0;
    let resizeFrameId = 0;
    let resizeHandler: (() => void) | undefined;
    let visibilityHandler: (() => void) | undefined;
    let intersectionObserver: IntersectionObserver | undefined;
    let resizeObserver: ResizeObserver | undefined;
    let heroInView = false;
    let pointerX = 0;
    let pointerY = 0;
    let pointerInViewport = false;
    let controller: {
      resize: () => void;
      render: (frame: DiplomaticGlobeFrame, time: number) => void;
      dispose: () => void;
    } | null = null;

    const handlePointerMove = (event: PointerEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      pointerInViewport = true;
    };
    const handlePointerLeave = () => {
      pointerInViewport = false;
    };

    const stopFrame = () => {
      if (!frameId) return;
      window.cancelAnimationFrame(frameId);
      frameId = 0;
    };

    const createScene = async () => {
      const { createDiplomaticGlobe } = await import('./createDiplomaticGlobe');
      if (disposed) return;
      controller = createDiplomaticGlobe(canvas);
      if (!controller) return;

      try {
        const animateScene = (time: number) => {
          frameId = 0;
          if (
            disposed ||
            !controller ||
            !heroInView ||
            document.visibilityState !== 'visible'
          ) {
            return;
          }

          const heroRect = hero.getBoundingClientRect();
          const heroWidth = Math.max(hero.clientWidth, 1);
          const heroHeight = Math.max(hero.clientHeight, 1);
          const scrollDistance = Math.max(0, heroDocumentTop - heroRect.top);
          const progress = smoothstep(scrollDistance / (heroHeight * 0.46));
          const targetScale = (getTargetDiameter(heroWidth) * 2.25) / heroHeight;
          const scale = lerp(targetScale * 0.88, targetScale, progress);
          const x = lerp(0.79, 0.5, progress);
          const y = lerp(0.52, 0.5, progress);
          const exitFade = smoothstep(
            Math.min(1, Math.max(0, heroRect.bottom / (heroHeight * 0.2))),
          );
          const globeOpacity = lerp(0.56, 0.48, progress) * exitFade;
          const orbitOpacity = lerp(0.38, 0.32, progress) * exitFade;
          const hitRadius = (scale * heroHeight) / 4.5;
          const pointerOffsetX =
            (pointerX - (heroRect.left + x * heroWidth)) / hitRadius;
          const pointerOffsetY =
            (pointerY - (heroRect.top + y * heroHeight)) / hitRadius;
          const isHovering =
            pointerInViewport &&
            exitFade > 0.12 &&
            pointerOffsetX * pointerOffsetX + pointerOffsetY * pointerOffsetY < 1;

          controller.render(
            {
              x,
              y,
              scale,
              globeOpacity,
              orbitOpacity,
              rotation: progress * 0.22,
              hover: isHovering ? 1 : 0,
              pointerTiltX: isHovering ? Math.max(-1, Math.min(1, pointerOffsetX)) : 0,
              pointerTiltY: isHovering ? Math.max(-1, Math.min(1, pointerOffsetY)) : 0,
            },
            time,
          );
          frameId = window.requestAnimationFrame(animateScene);
        };

        const scheduleFrame = () => {
          if (!frameId && heroInView && document.visibilityState === 'visible') {
            frameId = window.requestAnimationFrame(animateScene);
          }
        };
        const updateHeroVisibility = () => {
          const rect = hero.getBoundingClientRect();
          heroInView = rect.bottom > 0 && rect.top < window.innerHeight;
          if (heroInView) scheduleFrame();
          else stopFrame();
        };

        resizeHandler = () => {
          controller?.resize();
          updateHeroVisibility();
        };
        window.addEventListener('resize', resizeHandler);
        window.addEventListener('pointermove', handlePointerMove, { passive: true });
        window.addEventListener('pointerleave', handlePointerLeave);
        if ('ResizeObserver' in window) {
          resizeObserver = new ResizeObserver(controller.resize);
          resizeObserver.observe(canvas);
        }
        if ('IntersectionObserver' in window) {
          intersectionObserver = new IntersectionObserver((entries) => {
            heroInView = entries.some((entry) => entry.isIntersecting);
            if (heroInView) scheduleFrame();
            else stopFrame();
          });
          intersectionObserver.observe(hero);
        } else {
          updateHeroVisibility();
        }
        visibilityHandler = () => {
          if (document.visibilityState === 'visible') updateHeroVisibility();
          else stopFrame();
        };
        document.addEventListener('visibilitychange', visibilityHandler);
        resizeHandler();
        resizeFrameId = window.requestAnimationFrame(() => {
          resizeFrameId = 0;
          if (!disposed) controller?.resize();
        });
        updateHeroVisibility();
        setWebglReady(true);
      } catch (error) {
        stopFrame();
        if (resizeFrameId) window.cancelAnimationFrame(resizeFrameId);
        if (resizeHandler) {
          window.removeEventListener('resize', resizeHandler);
          resizeHandler = undefined;
        }
        resizeObserver?.disconnect();
        intersectionObserver?.disconnect();
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerleave', handlePointerLeave);
        if (visibilityHandler) {
          document.removeEventListener('visibilitychange', visibilityHandler);
        }
        controller?.dispose();
        controller = null;
        console.warn(
          'The diplomatic globe could not initialize; using its static fallback.',
          error,
        );
      }
    };

    void createScene().catch((error: unknown) => {
      if (!disposed) {
        console.error('Unable to load the diplomatic globe scene.', error);
      }
    });

    return () => {
      disposed = true;
      stopFrame();
      if (resizeFrameId) window.cancelAnimationFrame(resizeFrameId);
      if (resizeHandler) window.removeEventListener('resize', resizeHandler);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      if (visibilityHandler) {
        document.removeEventListener('visibilitychange', visibilityHandler);
      }
      controller?.dispose();
    };
  }, [motionAllowed, rootRef]);

  return (
    <div className="diplomatic-scene-layer" aria-hidden="true">
      {!webglReady ? <GlobeFallback /> : null}
      <canvas
        ref={canvasRef}
        className={`diplomatic-scene-canvas${webglReady ? ' is-ready' : ''}`}
        aria-hidden="true"
      />
    </div>
  );
}
=======
import { useEffect, useRef, useState, type RefObject } from 'react';
import { prefersReducedMotion } from '@/animations/motion';
import type { DiplomaticGlobeFrame } from './createDiplomaticGlobe';

function GlobeFallback() {
  return (
    <svg
      className="diplomatic-scene-fallback"
      viewBox="0 0 320 320"
      role="img"
      aria-label="Illustration of a navy diplomatic globe with gold orbital lines"
    >
      <defs>
        <radialGradient id="globe-surface" cx="35%" cy="28%">
          <stop offset="0%" stopColor="#354860" />
          <stop offset="100%" stopColor="#071D33" />
        </radialGradient>
        <clipPath id="globe-clip">
          <circle cx="160" cy="160" r="96" />
        </clipPath>
      </defs>
      <ellipse
        cx="160"
        cy="160"
        rx="143"
        ry="47"
        fill="none"
        stroke="#C5A052"
        strokeOpacity=".72"
        strokeWidth="1.2"
        transform="rotate(-24 160 160)"
      />
      <ellipse
        cx="160"
        cy="160"
        rx="127"
        ry="38"
        fill="none"
        stroke="#C5A052"
        strokeOpacity=".46"
        strokeWidth="1"
        transform="rotate(58 160 160)"
      />
      <circle cx="160" cy="160" r="96" fill="url(#globe-surface)" />
      <g
        clipPath="url(#globe-clip)"
        fill="none"
        stroke="#C5A052"
        strokeOpacity=".48"
        strokeWidth="1"
      >
        <ellipse cx="160" cy="160" rx="38" ry="96" />
        <ellipse cx="160" cy="160" rx="68" ry="96" />
        <ellipse cx="160" cy="160" rx="96" ry="32" />
        <ellipse cx="160" cy="160" rx="96" ry="64" />
        <path d="M92 124 105 109 121 104 131 112 129 127 119 136 111 151 99 148 94 139Z" />
        <path d="m138 159 14-8 17 4 9 13-6 15-12 9-7 23-10 15-8-17 1-20-9-17Z" />
        <path d="m176 112 16-9 22 5 9 13-8 12-15 4-10 13-12-5-8-14Z" />
        <path d="m193 156 14-8 18 6 8 15-13 12-15-2-9-10Z" />
      </g>
      <circle cx="160" cy="160" r="96" fill="none" stroke="#C5A052" strokeOpacity=".62" />
    </svg>
  );
}

function smoothstep(value: number): number {
  const clamped = Math.max(0, Math.min(1, value));
  return clamped * clamped * (3 - 2 * clamped);
}

function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

function getTargetDiameter(width: number): number {
  if (width >= 1440) return Math.min(980, width * 0.52);
  if (width >= 1024) return Math.max(650, Math.min(800, width * 0.52));
  return width * 0.58;
}

export function DiplomaticScene({
  rootRef,
}: {
  rootRef: RefObject<HTMLDivElement | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglReady, setWebglReady] = useState(false);
  const [motionAllowed, setMotionAllowed] = useState(false);

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktopPointer = window.matchMedia(
      '(min-width: 768px) and (hover: hover) and (pointer: fine)',
    );
    const updateMotion = () => {
      setMotionAllowed(desktopPointer.matches && !motionPreference.matches);
    };

    updateMotion();
    motionPreference.addEventListener('change', updateMotion);
    desktopPointer.addEventListener('change', updateMotion);
    return () => {
      motionPreference.removeEventListener('change', updateMotion);
      desktopPointer.removeEventListener('change', updateMotion);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const hero = root?.querySelector<HTMLElement>('#hero');
    const canvas = canvasRef.current;

    if (!motionAllowed) {
      setWebglReady(false);
      return;
    }
    if (!hero || !canvas || prefersReducedMotion()) return;

    const heroDocumentTop = hero.getBoundingClientRect().top + window.scrollY;
    let disposed = false;
    let frameId = 0;
    let resizeFrameId = 0;
    let resizeHandler: (() => void) | undefined;
    let visibilityHandler: (() => void) | undefined;
    let intersectionObserver: IntersectionObserver | undefined;
    let resizeObserver: ResizeObserver | undefined;
    let heroInView = false;
    let pointerX = 0;
    let pointerY = 0;
    let pointerInViewport = false;
    let controller: {
      resize: () => void;
      render: (frame: DiplomaticGlobeFrame, time: number) => void;
      dispose: () => void;
    } | null = null;

    const handlePointerMove = (event: PointerEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      pointerInViewport = true;
    };
    const handlePointerLeave = () => {
      pointerInViewport = false;
    };

    const stopFrame = () => {
      if (!frameId) return;
      window.cancelAnimationFrame(frameId);
      frameId = 0;
    };

    const createScene = async () => {
      const { createDiplomaticGlobe } = await import('./createDiplomaticGlobe');
      if (disposed) return;
      controller = createDiplomaticGlobe(canvas);
      if (!controller) return;

      try {
        const animateScene = (time: number) => {
          frameId = 0;
          if (
            disposed ||
            !controller ||
            !heroInView ||
            document.visibilityState !== 'visible'
          ) {
            return;
          }

          const heroRect = hero.getBoundingClientRect();
          const heroWidth = Math.max(hero.clientWidth, 1);
          const heroHeight = Math.max(hero.clientHeight, 1);
          const scrollDistance = Math.max(0, heroDocumentTop - heroRect.top);
          const progress = smoothstep(scrollDistance / (heroHeight * 0.46));
          const targetScale = (getTargetDiameter(heroWidth) * 2.25) / heroHeight;
          const scale = lerp(targetScale * 0.88, targetScale, progress);
          const x = lerp(0.79, 0.5, progress);
          const y = lerp(0.52, 0.5, progress);
          const exitFade = smoothstep(
            Math.min(1, Math.max(0, heroRect.bottom / (heroHeight * 0.2))),
          );
          const globeOpacity = lerp(0.56, 0.48, progress) * exitFade;
          const orbitOpacity = lerp(0.38, 0.32, progress) * exitFade;
          const hitRadius = (scale * heroHeight) / 4.5;
          const pointerOffsetX =
            (pointerX - (heroRect.left + x * heroWidth)) / hitRadius;
          const pointerOffsetY =
            (pointerY - (heroRect.top + y * heroHeight)) / hitRadius;
          const isHovering =
            pointerInViewport &&
            exitFade > 0.12 &&
            pointerOffsetX * pointerOffsetX + pointerOffsetY * pointerOffsetY < 1;

          controller.render(
            {
              x,
              y,
              scale,
              globeOpacity,
              orbitOpacity,
              rotation: progress * 0.22,
              hover: isHovering ? 1 : 0,
              pointerTiltX: isHovering ? Math.max(-1, Math.min(1, pointerOffsetX)) : 0,
              pointerTiltY: isHovering ? Math.max(-1, Math.min(1, pointerOffsetY)) : 0,
            },
            time,
          );
          frameId = window.requestAnimationFrame(animateScene);
        };

        const scheduleFrame = () => {
          if (!frameId && heroInView && document.visibilityState === 'visible') {
            frameId = window.requestAnimationFrame(animateScene);
          }
        };
        const updateHeroVisibility = () => {
          const rect = hero.getBoundingClientRect();
          heroInView = rect.bottom > 0 && rect.top < window.innerHeight;
          if (heroInView) scheduleFrame();
          else stopFrame();
        };

        resizeHandler = () => {
          controller?.resize();
          updateHeroVisibility();
        };
        window.addEventListener('resize', resizeHandler);
        window.addEventListener('pointermove', handlePointerMove, { passive: true });
        window.addEventListener('pointerleave', handlePointerLeave);
        if ('ResizeObserver' in window) {
          resizeObserver = new ResizeObserver(controller.resize);
          resizeObserver.observe(canvas);
        }
        if ('IntersectionObserver' in window) {
          intersectionObserver = new IntersectionObserver((entries) => {
            heroInView = entries.some((entry) => entry.isIntersecting);
            if (heroInView) scheduleFrame();
            else stopFrame();
          });
          intersectionObserver.observe(hero);
        } else {
          updateHeroVisibility();
        }
        visibilityHandler = () => {
          if (document.visibilityState === 'visible') updateHeroVisibility();
          else stopFrame();
        };
        document.addEventListener('visibilitychange', visibilityHandler);
        resizeHandler();
        resizeFrameId = window.requestAnimationFrame(() => {
          resizeFrameId = 0;
          if (!disposed) controller?.resize();
        });
        updateHeroVisibility();
        setWebglReady(true);
      } catch (error) {
        stopFrame();
        if (resizeFrameId) window.cancelAnimationFrame(resizeFrameId);
        if (resizeHandler) {
          window.removeEventListener('resize', resizeHandler);
          resizeHandler = undefined;
        }
        resizeObserver?.disconnect();
        intersectionObserver?.disconnect();
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerleave', handlePointerLeave);
        if (visibilityHandler) {
          document.removeEventListener('visibilitychange', visibilityHandler);
        }
        controller?.dispose();
        controller = null;
        console.warn(
          'The diplomatic globe could not initialize; using its static fallback.',
          error,
        );
      }
    };

    void createScene().catch((error: unknown) => {
      if (!disposed) {
        console.error('Unable to load the diplomatic globe scene.', error);
      }
    });

    return () => {
      disposed = true;
      stopFrame();
      if (resizeFrameId) window.cancelAnimationFrame(resizeFrameId);
      if (resizeHandler) window.removeEventListener('resize', resizeHandler);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      if (visibilityHandler) {
        document.removeEventListener('visibilitychange', visibilityHandler);
      }
      controller?.dispose();
    };
  }, [motionAllowed, rootRef]);

  return (
    <div className="diplomatic-scene-layer" aria-hidden="true">
      {!webglReady ? <GlobeFallback /> : null}
      <canvas
        ref={canvasRef}
        className={`diplomatic-scene-canvas${webglReady ? ' is-ready' : ''}`}
        aria-hidden="true"
      />
    </div>
  );
}
>>>>>>> b9e407e1765b42bcd62eaea8b310db9c502280e9
