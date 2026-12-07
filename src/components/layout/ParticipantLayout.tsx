import { useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useLenisScroll, usePageMotion } from '@/animations/motion';
import { Navbar } from '@/components/common/Navbar';
import { Footer } from '@/components/common/Footer';

export function ParticipantLayout() {
  const mainRef = useRef<HTMLElement | null>(null);
  const location = useLocation();

  useLenisScroll();
  usePageMotion(mainRef, location.pathname);

  return (
    <div className="flex min-h-screen flex-col bg-light-surface text-light-on-surface">
      <a href="#participant-main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <div className="participant-status-band sticky top-16 z-30 border-b border-border-hairline bg-pure-white/95 lg:top-20">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 px-gutter-md py-3 font-label text-label-md uppercase lg:px-gutter-lg">
          <span className="text-midnight-navy">Delegate Portal</span>
          <div className="flex items-center gap-gutter-lg text-navy-70">
            <Link to="/dashboard" className="hover:text-midnight-navy">
              Dashboard
            </Link>
            <Link to="/login" className="hover:text-midnight-navy">
              /login OTP
            </Link>
            <Link to="/register" className="hover:text-midnight-navy">
              New Registration
            </Link>
          </div>
        </div>
      </div>
      <main
        id="participant-main-content"
        ref={mainRef}
        className="mx-auto w-full max-w-[1360px] flex-1 px-gutter-md py-gutter-xl lg:px-gutter-lg"
        tabIndex={-1}
      >
        <div key={location.pathname} className="page-route-motion">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
}
