import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { prefersReducedMotion } from '@/animations/motion';

export interface ScrollStackItemProps {
  children: ReactNode;
  className?: string;
}

export function ScrollStackItem({
  children,
  className = '',
}: ScrollStackItemProps) {
  return (
    <div className={`scroll-stack-card ${className}`.trim()}>{children}</div>
  );
}

export interface ScrollStackProps {
  children: ReactNode;
  className?: string;
  itemDistance?: number;
  itemStackDistance?: number;
  stackPosition?: string | number;
  itemScale?: number;
  baseScale?: number;
  dimAmount?: number;
  blurAmount?: number;
  rotationAmount?: number;
  holdDistance?: number;
  useWindowScroll?: boolean;
}

function parseStackPosition(
  stackPosition: string | number,
  viewportHeight: number,
): number {
  if (typeof stackPosition === 'number') return stackPosition;
  const trimmed = stackPosition.trim();
  if (trimmed.endsWith('%')) {
    const pct = Number.parseFloat(trimmed.slice(0, -1));
    if (Number.isFinite(pct)) {
      return (pct / 100) * viewportHeight;
    }
  }
  const px = Number.parseFloat(trimmed);
  return Number.isFinite(px) ? px : viewportHeight * 0.15;
}

/**
 * Scroll-driven card-stacking container (React Bits ScrollStack pattern).
 * Uses normal page scrolling (useWindowScroll) without trapping the user
 * in a nested scrollport, preserving inner card interactions like FlipCard.
 */
export function ScrollStack({
  children,
  className = '',
  itemDistance = 110,
  itemStackDistance = 28,
  stackPosition = '15%',
  itemScale = 0.045,
  baseScale = 0.82,
  dimAmount = 0.18,
  blurAmount = 0,
  rotationAmount = 0,
  holdDistance = 180,
  useWindowScroll = true,
}: ScrollStackProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const cardBaseTopsRef = useRef<number[]>([]);
  const [reducedMotion, setReducedMotion] = useState(() =>
    prefersReducedMotion(),
  );
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280,
  );

  const items = useMemo(
    () => Children.toArray(children).filter(isValidElement),
    [children],
  );

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Responsive tuning so tablet and mobile stay readable without excessive overlap
  const responsive = useMemo(() => {
    if (viewportWidth < 640) {
      return {
        itemDistance: Math.min(itemDistance, 44),
        itemStackDistance: Math.min(itemStackDistance, 16),
        itemScale: Math.min(itemScale, 0.03),
        baseScale: Math.max(baseScale, 0.88),
        dimAmount: Math.min(dimAmount, 0.12),
        holdDistance: Math.min(holdDistance, 72),
      };
    }
    if (viewportWidth < 1024) {
      return {
        itemDistance: Math.min(itemDistance, 76),
        itemStackDistance: Math.min(itemStackDistance, 22),
        itemScale: Math.min(itemScale, 0.038),
        baseScale: Math.max(baseScale, 0.85),
        dimAmount: Math.min(dimAmount, 0.16),
        holdDistance: Math.min(holdDistance, 120),
      };
    }
    return {
      itemDistance,
      itemStackDistance,
      itemScale,
      baseScale,
      dimAmount,
      holdDistance,
    };
  }, [
    viewportWidth,
    itemDistance,
    itemStackDistance,
    itemScale,
    baseScale,
    dimAmount,
    holdDistance,
  ]);

  const measureCards = useCallback(() => {
    const cards = cardRefs.current.slice(0, items.length);
    const scrollTop = window.scrollY || window.pageYOffset || 0;
    cardBaseTopsRef.current = cards.map((card) => {
      if (!card) return 0;
      const prevTransform = card.style.transform;
      card.style.transform = 'none';
      const top = card.getBoundingClientRect().top + scrollTop;
      card.style.transform = prevTransform;
      return top;
    });
  }, [items.length]);

  const updateTransforms = useCallback(() => {
    const cards = cardRefs.current.slice(0, items.length);
    const total = cards.length;
    if (total === 0) return;

    const scrollTop = window.scrollY || window.pageYOffset || 0;
    const vh = window.innerHeight || 800;
    const stackPx = Math.max(
      96,
      parseStackPosition(stackPosition, vh),
    );
    const tops = cardBaseTopsRef.current;
    if (tops.length !== total) return;

    const pinStarts = tops.map(
      (top, i) => top - stackPx - responsive.itemStackDistance * i,
    );
    const lastPinStart = pinStarts[total - 1] ?? 0;
    const pinEnd = lastPinStart + responsive.holdDistance;

    for (let i = 0; i < total; i++) {
      const card = cards[i];
      if (!card) continue;

      const cardTop = tops[i];
      const pinStart = pinStarts[i];
      const pinnedOffset = stackPx + responsive.itemStackDistance * i;

      let translateY = 0;
      if (scrollTop >= pinStart && scrollTop <= pinEnd) {
        translateY = scrollTop - cardTop + pinnedOffset;
      } else if (scrollTop > pinEnd) {
        translateY = pinEnd - cardTop + pinnedOffset;
      }

      const depthSpan = Math.max(1, lastPinStart - pinStart);
      const rawScaleProgress =
        i === total - 1
          ? 0
          : Math.min(1, Math.max(0, (scrollTop - pinStart) / depthSpan));

      const targetScale = Math.max(
        responsive.baseScale,
        1 - (total - 1 - i) * responsive.itemScale,
      );
      const scale = 1 - rawScaleProgress * (1 - targetScale);

      const dimFactor =
        i === total - 1
          ? 0
          : rawScaleProgress *
            responsive.dimAmount *
            ((total - 1 - i) / Math.max(1, total - 1));
      const brightness = Math.max(0.75, 1 - dimFactor);

      const rotate =
        rotationAmount !== 0
          ? rawScaleProgress * rotationAmount * (i % 2 === 0 ? -1 : 1)
          : 0;
      const blur =
        blurAmount > 0 ? rawScaleProgress * blurAmount * (total - 1 - i) : 0;

      card.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})${
        rotate !== 0 ? ` rotate(${rotate.toFixed(2)}deg)` : ''
      }`;
      card.style.filter =
        brightness < 0.999 || blur > 0.05
          ? `brightness(${brightness.toFixed(3)})${
              blur > 0.05 ? ` blur(${blur.toFixed(1)}px)` : ''
            }`
          : '';
      card.style.zIndex = String(i + 1);
    }
  }, [items.length, stackPosition, responsive, rotationAmount, blurAmount]);

  useEffect(() => {
    if (reducedMotion || !useWindowScroll) return;

    let frameId = 0;
    const scheduleUpdate = () => {
      if (frameId) return;
      frameId = window.requestAnimationFrame(() => {
        frameId = 0;
        updateTransforms();
      });
    };

    const handleResize = () => {
      setViewportWidth(window.innerWidth);
      measureCards();
      scheduleUpdate();
    };

    measureCards();
    updateTransforms();

    let resizeObserver: ResizeObserver | undefined;
    if ('ResizeObserver' in window && containerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        measureCards();
        scheduleUpdate();
      });
      resizeObserver.observe(containerRef.current);
    }

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', handleResize);

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
    };
  }, [reducedMotion, useWindowScroll, measureCards, updateTransforms]);

  if (reducedMotion) {
    return (
      <div
        ref={containerRef}
        className={`grid grid-cols-1 gap-gutter-lg md:grid-cols-2 ${className}`.trim()}
      >
        {items.map((child, idx) => (
          <div key={idx}>{child}</div>
        ))}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`scroll-stack-container ${className}`.trim()}
    >
      <div
        className="scroll-stack-inner"
        style={{
          paddingBottom: `${responsive.holdDistance + 56}px`,
        }}
      >
        {items.map((child, idx) => (
          <div
            key={idx}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            className="scroll-stack-slot"
            style={{
              marginBottom:
                idx < items.length - 1 ? `${responsive.itemDistance}px` : '0px',
            }}
          >
            {child}
          </div>
        ))}
      </div>
    </div>
  );
}
