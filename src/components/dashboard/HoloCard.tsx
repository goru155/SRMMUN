import { useEffect, useRef, type ReactNode } from 'react';
import { prefersReducedMotion } from '@/animations/motion';

export interface HoloCardProps {
  children: ReactNode;
  className?: string;
  maxTiltDeg?: number;
}

/**
 * Interactive holographic credential wrapper (React Bits HoloCard pattern).
 * Tracks pointer/touch coordinates via smoothed rAF interpolation and drives
 * CSS custom properties for restrained 3D tilt and iridescent foil glare.
 */
export function HoloCard({
  children,
  className = '',
  maxTiltDeg = 6.5,
}: HoloCardProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({ px: 50, py: 50, active: false });
  const currentRef = useRef({ px: 50, py: 50, opacity: 0 });
  const frameRef = useRef(0);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    const reduced = prefersReducedMotion();
    const applyVars = (px: number, py: number, opacity: number) => {
      const nx = (px - 50) / 50;
      const ny = (py - 50) / 50;
      const rx = reduced ? 0 : -ny * maxTiltDeg * opacity;
      const ry = reduced ? 0 : nx * maxTiltDeg * opacity;
      const angle = 115 + nx * 38 + ny * 18;

      el.style.setProperty('--holo-px', `${px.toFixed(2)}%`);
      el.style.setProperty('--holo-py', `${py.toFixed(2)}%`);
      el.style.setProperty('--holo-rx', `${rx.toFixed(2)}deg`);
      el.style.setProperty('--holo-ry', `${ry.toFixed(2)}deg`);
      el.style.setProperty('--holo-angle', `${angle.toFixed(1)}deg`);
      el.style.setProperty('--holo-opacity', opacity.toFixed(3));
    };

    applyVars(50, 50, 0);
    if (reduced) return;

    const tick = () => {
      frameRef.current = 0;
      const target = targetRef.current;
      const cur = currentRef.current;
      const targetOpacity = target.active ? 1 : 0;
      const targetPx = target.active ? target.px : 50;
      const targetPy = target.active ? target.py : 50;

      cur.px += (targetPx - cur.px) * 0.14;
      cur.py += (targetPy - cur.py) * 0.14;
      cur.opacity += (targetOpacity - cur.opacity) * 0.12;

      applyVars(cur.px, cur.py, cur.opacity);

      const settled =
        Math.abs(targetPx - cur.px) < 0.08 &&
        Math.abs(targetPy - cur.py) < 0.08 &&
        Math.abs(targetOpacity - cur.opacity) < 0.008;

      if (!settled) {
        frameRef.current = window.requestAnimationFrame(tick);
      }
    };

    const startTick = () => {
      if (!frameRef.current) {
        frameRef.current = window.requestAnimationFrame(tick);
      }
    };

    const updateFromClient = (clientX: number, clientY: number) => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const px = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
      const py = Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100));
      targetRef.current = { px, py, active: true };
      startTick();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch' && event.buttons === 0) return;
      updateFromClient(event.clientX, event.clientY);
    };

    const handlePointerDown = (event: PointerEvent) => {
      updateFromClient(event.clientX, event.clientY);
    };

    const handlePointerLeave = () => {
      targetRef.current.active = false;
      startTick();
    };

    el.addEventListener('pointermove', handlePointerMove, { passive: true });
    el.addEventListener('pointerdown', handlePointerDown, { passive: true });
    el.addEventListener('pointerup', handlePointerLeave, { passive: true });
    el.addEventListener('pointercancel', handlePointerLeave, { passive: true });
    el.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
      el.removeEventListener('pointermove', handlePointerMove);
      el.removeEventListener('pointerdown', handlePointerDown);
      el.removeEventListener('pointerup', handlePointerLeave);
      el.removeEventListener('pointercancel', handlePointerLeave);
      el.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [maxTiltDeg]);

  return (
    <div className={`holo-card-perspective ${className}`.trim()}>
      <div ref={wrapRef} className="holo-card-tilt relative">
        {children}
        <div className="holo-card-foil" aria-hidden="true" />
        <div className="holo-card-glare" aria-hidden="true" />
      </div>
    </div>
  );
}
