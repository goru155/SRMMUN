import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { animate, EASE_EDITORIAL, prefersReducedMotion } from '@/animations/motion';
import { PUBLIC_ROUTES } from '@/lib/constants';
import { BRAND_ASSETS, SEED_SITE_SETTINGS } from '@/services/seedData';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [crestError, setCrestError] = useState(false);
  const drawerRef = useRef<HTMLElement | null>(null);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!mobileOpen || !drawerRef.current || prefersReducedMotion()) return;
    animate(drawerRef.current, {
      translateY: [-8, 0],
      opacity: [0, 1],
      duration: 280,
      ease: EASE_EDITORIAL,
    });
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const isNavActive = (path: string) => {
    if (path.includes('#')) {
      const [base, hash] = path.split('#');
      return location.pathname === base && location.hash === `#${hash}`;
    }
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-antique-gold/40 bg-midnight-navy text-pure-white">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-gutter-sm px-gutter-md lg:h-20 lg:gap-gutter-lg lg:px-gutter-lg">
        <Link to="/" className="group flex shrink-0 items-center gap-gutter-sm lg:gap-gutter-md">
          <div className="shrink-0 rounded-sm bg-pure-white p-1">
            {!crestError ? (
              <img
                src={BRAND_ASSETS.crestUrl}
                alt="SRMMUN Official Crest"
                onError={() => setCrestError(true)}
                className="h-9 w-9 object-contain lg:h-11 lg:w-11"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center font-display text-sm font-bold text-midnight-navy lg:h-11 lg:w-11">
                SRM
              </div>
            )}
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-title-md tracking-wide text-pure-white lg:text-title-lg">
              {SEED_SITE_SETTINGS.festName}
            </span>
            <span className="font-label text-label-sm uppercase text-antique-gold lg:text-label-md">
              {SEED_SITE_SETTINGS.hostInstitution}
            </span>
          </div>
        </Link>

        <nav aria-label="Primary Navigation" className="hidden items-center gap-gutter-lg lg:flex">
          {PUBLIC_ROUTES.map((item) => {
            const active = isNavActive(item.path);
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={`editorial-nav-link font-label text-label-md uppercase transition-colors duration-180 ${
                  active
                    ? 'is-active text-antique-gold'
                    : 'text-ice-blue hover:text-antique-gold'
                }`}
              >
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="hidden shrink-0 items-center gap-gutter-md lg:flex">
          <Link
            to="/login"
            className="hidden font-label text-label-md uppercase text-ice-blue transition-colors duration-180 hover:text-antique-gold xl:inline-flex"
          >
            Delegate Login
          </Link>
          <Link
            to="/register"
            data-component-type="button"
            className="inline-flex items-center justify-center gap-gutter-sm rounded-sm border border-antique-gold bg-antique-gold px-gutter-lg py-2.5 text-midnight-navy transition-colors duration-180 hover:bg-gold-tint active:scale-[0.98]"
          >
            <span className="font-label text-label-lg uppercase">Register Now</span>
          </Link>
        </div>

        <div className="flex items-center gap-gutter-sm lg:hidden">
          <Link
            to="/register"
            className="rounded-sm bg-antique-gold px-3 py-1.5 font-label text-label-sm uppercase text-midnight-navy"
          >
            Register
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-primary-navigation"
            className="flex h-10 w-10 items-center justify-center rounded-sm border border-antique-gold/60 text-pure-white"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              {mobileOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <nav
          id="mobile-primary-navigation"
          ref={drawerRef}
          aria-label="Mobile Navigation"
          className="flex flex-col gap-gutter-md border-t border-antique-gold/30 bg-midnight-navy px-gutter-md py-gutter-lg lg:hidden"
        >
          {PUBLIC_ROUTES.map((item) => {
            const active = isNavActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={`border-b border-antique-gold/20 py-1 font-label text-label-lg uppercase ${
                  active ? 'text-antique-gold' : 'text-ice-blue'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            to="/dashboard"
            onClick={() => setMobileOpen(false)}
            className="pt-gutter-sm font-label text-label-md uppercase text-antique-gold"
          >
            Delegate Portal (/dashboard)
          </Link>
        </nav>
      ) : null}
    </header>
  );
}
