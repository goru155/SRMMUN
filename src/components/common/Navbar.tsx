import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { prefersReducedMotion } from '@/animations/motion';
import { PUBLIC_ROUTES } from '@/lib/constants';
import { BRAND_ASSETS, SEED_SITE_SETTINGS } from '@/services/seedData';

type NavWheelItem = {
  label: string;
  path: string;
  kind: 'route' | 'auth' | 'cta';
};

const NAV_ITEMS: NavWheelItem[] = [
  ...PUBLIC_ROUTES.map((item) => ({
    label: item.label,
    path: item.path,
    kind: 'route' as const,
  })),
  { label: 'Delegate Login', path: '/login', kind: 'auth' },
  { label: 'Register Now', path: '/register', kind: 'cta' },
];

// Group 1 (0..6): Site routes in two balanced radial arcs; Group 2 (7..8): Login & Register paired together
const TOP_LEFT_POLAR = [
  { angle: -4, radius: 156 }, // Home
  { angle: 22, radius: 156 }, // About
  { angle: 48, radius: 156 }, // Committees
  { angle: 74, radius: 156 }, // Schedule
  { angle: -2, radius: 282 }, // Secretariat
  { angle: 18, radius: 282 }, // Sponsors
  { angle: 38, radius: 282 }, // Contact
  { angle: 64, radius: 236 }, // Delegate Login (paired with Register)
  { angle: 72, radius: 284 }, // Register Now (paired with Login)
] as const;

const CENTER_LEFT_POLAR = [
  { angle: -62, radius: 156 }, // Home
  { angle: -28, radius: 156 }, // About
  { angle: 6, radius: 156 },   // Committees
  { angle: 40, radius: 156 },  // Schedule
  { angle: -52, radius: 282 }, // Secretariat
  { angle: -18, radius: 282 }, // Sponsors
  { angle: 16, radius: 282 },  // Contact
  { angle: 52, radius: 246 },  // Delegate Login (paired with Register)
  { angle: 61, radius: 292 },  // Register Now (paired with Login)
] as const;

const SCROLL_TRAVEL_PX = 340;

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [crestError, setCrestError] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [scrollT, setScrollT] = useState(0);
  const [viewport, setViewport] = useState(() =>
    typeof window !== 'undefined'
      ? { width: window.innerWidth, height: window.innerHeight }
      : { width: 1280, height: 800 },
  );

  const hubRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const location = useLocation();

  useEffect(() => {
    setIsOpen(false);
    setHoveredIndex(null);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const reduced = prefersReducedMotion();
    let frameId = 0;
    let targetT = Math.min(1, Math.max(0, window.scrollY / SCROLL_TRAVEL_PX));
    let currentT = targetT;
    setScrollT(currentT);

    const tick = () => {
      frameId = 0;
      const diff = targetT - currentT;
      if (Math.abs(diff) < 0.002) {
        currentT = targetT;
        setScrollT(currentT);
        return;
      }
      currentT += diff * 0.16;
      setScrollT(currentT);
      frameId = window.requestAnimationFrame(tick);
    };

    const handleScroll = () => {
      targetT = Math.min(1, Math.max(0, window.scrollY / SCROLL_TRAVEL_PX));
      if (reduced) {
        currentT = targetT;
        setScrollT(currentT);
        return;
      }
      if (!frameId) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const handleResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setHoveredIndex(null);
      }
    };
    const handlePointerDownOutside = (event: PointerEvent) => {
      if (hubRef.current && !hubRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setHoveredIndex(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDownOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDownOutside);
    };
  }, [isOpen]);

  const isNavActive = (path: string) => {
    if (path.includes('#')) {
      const [base, hash] = path.split('#');
      return location.pathname === base && location.hash === `#${hash}`;
    }
    if (path === '/') {
      return location.pathname === '/';
    }
    if (path === '/about') {
      return (
        location.pathname === '/about' &&
        location.hash !== '#secretariat-grid'
      );
    }
    return (
      location.pathname === path || location.pathname.startsWith(`${path}/`)
    );
  };

  const activeIndex = useMemo(() => {
    const idx = NAV_ITEMS.findIndex((item) => isNavActive(item.path));
    return idx >= 0 ? idx : 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.hash]);

  const isCompact = viewport.width < 768;
  const logoSize = isCompact ? 56 : 68;
  const edgeOffset = isCompact ? 14 : 24;
  const maxTravelY = Math.max(0, viewport.height / 2 - edgeOffset - logoSize / 2);
  const easedT = scrollT * scrollT * (3 - 2 * scrollT);
  const translateY = easedT * maxTravelY;

  const radiusScale = useMemo(() => {
    if (viewport.width < 480) return 0.68;
    if (viewport.width < 768) return 0.78;
    if (viewport.width < 1024) return 0.88;
    return 1;
  }, [viewport.width]);

  const focusedOrActiveIndex = hoveredIndex ?? activeIndex;
  const getPolar = (index: number) => {
    const start = TOP_LEFT_POLAR[index];
    const end = CENTER_LEFT_POLAR[index];
    return {
      angle: start.angle + (end.angle - start.angle) * easedT,
      radius: (start.radius + (end.radius - start.radius) * easedT) * radiusScale,
    };
  };

  const pointerAngleDeg = getPolar(focusedOrActiveIndex).angle;

  const handleWheelKeyDown = (
    index: number,
    event: React.KeyboardEvent<HTMLAnchorElement>,
  ) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = (index + 1) % NAV_ITEMS.length;
      setHoveredIndex(next);
      itemRefs.current[next]?.focus();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = (index - 1 + NAV_ITEMS.length) % NAV_ITEMS.length;
      setHoveredIndex(prev);
      itemRefs.current[prev]?.focus();
    }
  };

  const handleLogoClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const isTouchOnly =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(hover: none)').matches;
    if (isTouchOnly && !isOpen) {
      event.preventDefault();
      setIsOpen(true);
    }
  };

  return (
    <header
      ref={hubRef}
      style={{
        left: `${edgeOffset}px`,
        top: `${edgeOffset}px`,
        transform: `translate3d(0, ${translateY.toFixed(1)}px, 0)`,
      }}
      onMouseLeave={() => {
        setIsOpen(false);
        setHoveredIndex(null);
      }}
      onBlur={(event) => {
        if (!hubRef.current?.contains(event.relatedTarget as Node | null)) {
          setIsOpen(false);
          setHoveredIndex(null);
        }
      }}
      className="pointer-events-none fixed z-40"
    >
      <div
        className="relative"
        style={{
          width: `${logoSize}px`,
          height: `${logoSize}px`,
        }}
      >
        {/* Radial hover bridge & soft midnight backdrop (only active while open) */}
        <div
          aria-hidden="true"
          className={`radial-hover-scrim${isOpen ? ' is-open' : ''}`}
        />

        {/* OptionWheel-adapted radial needle rotating behind the stationary crest */}
        <div
          aria-hidden="true"
          className={`radial-hover-indicator${isOpen ? ' is-open' : ''}`}
          style={{
            transform: `rotate(${pointerAngleDeg.toFixed(1)}deg)`,
          }}
        >
          <span className="radial-hover-indicator-arm" />
        </div>

        {/* Stationary Central SRMMUN Crest (triggers reveal on cursor hover) */}
        <Link
          to="/"
          aria-label={`${SEED_SITE_SETTINGS.festName} — Navigation Menu & Home`}
          aria-expanded={isOpen}
          onMouseEnter={() => setIsOpen(true)}
          onFocus={() => setIsOpen(true)}
          onClick={handleLogoClick}
          className="pointer-events-auto relative z-30 flex h-full w-full items-center justify-center rounded-full border-2 border-antique-gold bg-pure-white p-1.5 shadow-[0_8px_28px_rgba(7,29,51,0.34)] transition-transform duration-300 hover:scale-105"
        >
          {!crestError ? (
            <img
              src={BRAND_ASSETS.crestUrl}
              alt="SRMMUN Official Crest"
              onError={() => setCrestError(true)}
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="font-display text-sm font-bold text-midnight-navy">
              SRM
            </span>
          )}
        </Link>

        {/* Borderless Radial Navigation Options (hidden until cursor hovers the logo) */}
        <nav
          aria-label="Primary Radial Navigation"
          aria-hidden={!isOpen}
          className="absolute inset-0 z-20"
        >
          {NAV_ITEMS.map((item, index) => {
            const { angle, radius } = getPolar(index);
            const rad = (angle * Math.PI) / 180;
            const x = Math.cos(rad) * radius;
            const y = Math.sin(rad) * radius;
            const active = isNavActive(item.path);
            const isHovered = hoveredIndex === index;
            const shouldBlur = isOpen && !isHovered && !active;

            return (
              <Link
                key={item.path}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                to={item.path}
                tabIndex={isOpen ? 0 : -1}
                aria-current={active ? 'page' : undefined}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex((prev) => (prev === index ? null : prev))}
                onFocus={() => {
                  setIsOpen(true);
                  setHoveredIndex(index);
                }}
                onKeyDown={(e) => handleWheelKeyDown(index, e)}
                onClick={() => setIsOpen(false)}
                style={{
                  transform: isOpen
                    ? `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${
                        shouldBlur ? 0.94 : 1
                      })`
                    : 'translate(-50%, -50%) translate3d(0px, 0px, 0) scale(0.72)',
                }}
                className={`radial-hover-option border-0 whitespace-nowrap rounded-sm px-2.5 py-1 font-label text-label-sm uppercase md:px-3 md:text-label-md ${
                  isOpen
                    ? shouldBlur
                      ? 'pointer-events-auto is-blurred'
                      : 'pointer-events-auto opacity-100'
                    : 'pointer-events-none opacity-0'
                } ${
                  item.kind === 'cta'
                    ? active || isHovered
                      ? 'bg-antique-gold text-midnight-navy shadow-md'
                      : 'bg-antique-gold/95 text-midnight-navy shadow-sm'
                    : active
                      ? 'bg-midnight-navy/90 text-antique-gold'
                      : isHovered
                        ? 'bg-midnight-navy/90 text-pure-white'
                        : 'bg-midnight-navy/72 text-ice-blue'
                }`}
              >
                <span className="relative">
                  {item.label}
                  {active && item.kind !== 'cta' ? (
                    <span
                      aria-hidden="true"
                      className="absolute right-0 -bottom-1 left-0 h-[1.5px] bg-antique-gold"
                    />
                  ) : null}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
