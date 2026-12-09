import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import {
  prefersReducedMotion,
  useLenisScroll,
  usePageMotion,
} from '@/animations/motion';
import { Navbar } from '@/components/common/Navbar';
import { Footer } from '@/components/common/Footer';
import { ScrollGlobeIntro } from '@/components/home/ScrollGlobeIntro';

export type MainLayoutOutletContext = {
  homeRevealed: boolean;
};

export function MainLayout() {
  const mainRef = useRef<HTMLElement | null>(null);
  const location = useLocation();
  const isHome = location.pathname === '/';

  const [introCompleted, setIntroCompleted] = useState(false);
  const [homeRevealed, setHomeRevealed] = useState(
    () => !isHome || Boolean(location.hash) || prefersReducedMotion(),
  );

  const showIntro = isHome && !introCompleted && !location.hash;

  useLenisScroll(!showIntro);
  usePageMotion(mainRef, location.pathname);

  useEffect(() => {
    if (!showIntro) {
      setHomeRevealed(true);
    }
  }, [showIntro]);

  useEffect(() => {
    if (isHome && !location.hash && !showIntro) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [isHome, location.hash, showIntro]);

  return (
    <div className="flex min-h-screen flex-col bg-light-surface text-light-on-surface">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      {showIntro ? (
        <ScrollGlobeIntro
          onRevealStart={() => setHomeRevealed(true)}
          onComplete={() => {
            setHomeRevealed(true);
            setIntroCompleted(true);
          }}
        />
      ) : null}
      <div
        className={`flex min-h-screen flex-col transition-opacity duration-700 ease-out ${
          homeRevealed ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <Navbar />
        <main id="main-content" ref={mainRef} className="flex-1" tabIndex={-1}>
          <div key={location.pathname} className="page-route-motion">
            <Outlet context={{ homeRevealed } satisfies MainLayoutOutletContext} />
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
}
