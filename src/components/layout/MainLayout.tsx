import { useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useLenisScroll, usePageMotion } from '@/animations/motion';
import { Navbar } from '@/components/common/Navbar';
import { Footer } from '@/components/common/Footer';

export function MainLayout() {
  const mainRef = useRef<HTMLElement | null>(null);
  const location = useLocation();

  useLenisScroll();
  usePageMotion(mainRef, location.pathname);

  return (
    <div className="flex min-h-screen flex-col bg-light-surface text-light-on-surface">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" ref={mainRef} className="flex-1" tabIndex={-1}>
        <div key={location.pathname} className="page-route-motion">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
}
