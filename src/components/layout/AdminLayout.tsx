import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BRAND_ASSETS } from '@/services/seedData';
import { supabase } from '@/services/supabase';

interface AdminNavItem {
  label: string;
  path: string;
  icon: string;
  end: boolean;
}

interface AdminNavGroup {
  heading: string;
  items: AdminNavItem[];
}

const ADMIN_GROUPS: AdminNavGroup[] = [
  {
    heading: 'Operations',
    items: [
      { label: 'Overview', path: '/admin', icon: 'dashboard', end: true },
      {
        label: 'QR Check-in',
        path: '/admin/check-in',
        icon: 'qr_code_scanner',
        end: false,
      },
      {
        label: 'Registrations / ID Review',
        path: '/admin/registrations',
        icon: 'badge',
        end: false,
      },
      {
        label: 'Payments',
        path: '/admin/payments',
        icon: 'payments',
        end: false,
      },
      {
        label: 'Committees / Events',
        path: '/admin/events',
        icon: 'account_balance',
        end: false,
      },
    ],
  },
  {
    heading: 'Content & Comms',
    items: [
      {
        label: 'Sponsors / Ads',
        path: '/admin/sponsors',
        icon: 'handshake',
        end: false,
      },
      {
        label: 'Announcements',
        path: '/admin/announcements',
        icon: 'campaign',
        end: false,
      },
      {
        label: 'Enquiries',
        path: '/admin/enquiries',
        icon: 'inbox',
        end: false,
      },
    ],
  },
  {
    heading: 'Governance',
    items: [
      {
        label: 'Team Access',
        path: '/admin/team',
        icon: 'admin_panel_settings',
        end: false,
      },
      {
        label: 'Site Settings',
        path: '/admin/settings',
        icon: 'tune',
        end: false,
      },
      {
        label: 'Audit Logs',
        path: '/admin/audit-logs',
        icon: 'history',
        end: false,
      },
    ],
  },
];

// Shared staff-console frame: navigation, responsive menu, sign-out, and page outlet.
export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [crestError, setCrestError] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const handleSignOut = async () => {
    // Supabase clears the saved session; then return the user to the sign-in page.
    await supabase?.auth.signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-light-surface text-light-on-surface">
      <a href="#admin-main-content" className="skip-link">
        Skip to main content
      </a>
      {/* Staff Authenticated Header */}
      <header className="sticky top-0 z-40 border-b border-antique-gold/40 bg-midnight-navy text-pure-white">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-gutter-md px-gutter-md lg:h-20 lg:px-gutter-lg">
          <div className="flex items-center gap-gutter-sm lg:gap-gutter-md">
            <Link to="/admin" className="flex items-center gap-gutter-sm lg:gap-gutter-md">
              <div className="shrink-0 rounded-sm bg-pure-white p-1">
                {!crestError ? (
                  <img
                    src={BRAND_ASSETS.crestUrl}
                    alt="SRMMUN Official Crest"
                    onError={() => setCrestError(true)}
                    className="h-9 w-9 object-contain lg:h-11 lg:w-11"
                  />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center font-display text-xs font-bold text-midnight-navy lg:h-11 lg:w-11">
                    SRM
                  </div>
                )}
              </div>
              <div className="flex flex-col">
                <span className="font-headline text-title-md text-pure-white lg:text-title-lg">
                  SRMMUN Staff Console
                </span>
                <span className="font-label text-label-sm uppercase text-antique-gold">
                  Role-Based Access • Supabase Auth (MFA)
                </span>
              </div>
            </Link>
          </div>

          <div className="hidden items-center gap-gutter-md lg:flex">
            <span className="rounded-sm border border-antique-gold/50 bg-navy-80 px-3 py-1 font-label text-label-sm uppercase text-ice-blue">
              Staff Access
            </span>
            <Link
              to="/dashboard"
              className="font-label text-label-md uppercase text-ice-blue transition-colors hover:text-antique-gold"
            >
              Delegate Pass
            </Link>
            <Link
              to="/"
              className="font-label text-label-md uppercase text-ice-blue transition-colors hover:text-antique-gold"
            >
              Public Site
            </Link>
            <Link
              to="/admin/login"
              onClick={(event) => { event.preventDefault(); void handleSignOut(); }}
              className="rounded-sm border border-antique-gold/60 px-3 py-1.5 font-label text-label-md uppercase text-antique-gold transition-colors hover:bg-navy-80"
            >
              Sign Out
            </Link>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <Link
              to="/admin/login"
              onClick={(event) => { event.preventDefault(); void handleSignOut(); }}
              className="rounded-sm border border-antique-gold/60 px-2.5 py-1 font-label text-label-sm uppercase text-antique-gold"
            >
              Sign Out
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle Admin Modules"
              aria-expanded={mobileOpen}
              className="flex h-10 w-10 items-center justify-center rounded-sm border border-antique-gold/40 text-pure-white"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {mobileOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Collapsible Module Drawer */}
        {mobileOpen ? (
          <nav
            aria-label="Mobile Admin Modules"
            className="flex flex-col gap-1.5 border-t border-antique-gold/40 bg-midnight-navy px-gutter-md py-3 text-pure-white lg:hidden"
          >
            {ADMIN_GROUPS.flatMap((g) => g.items).map((item) => {
              const active = item.end
                ? location.pathname === item.path
                : location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-sm px-3 py-2 text-left font-label text-label-sm uppercase ${
                    active
                      ? 'bg-navy-80 text-antique-gold'
                      : 'text-ice-blue hover:bg-navy-80/60'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}
      </header>

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:flex-row">
        {/* Desktop Persistent Sidebar */}
        <aside
          aria-label="Admin Console Modules"
          className="hidden w-64 shrink-0 flex-col gap-1.5 border-r border-border-hairline bg-pure-white p-gutter-md lg:sticky lg:top-20 lg:flex lg:h-[calc(100vh-5rem)] lg:self-start lg:overflow-y-auto"
        >
          {ADMIN_GROUPS.map((group, idx) => (
            <div key={group.heading} className="flex flex-col gap-1">
              <span
                className={`px-3 font-label text-label-sm uppercase text-slate-accessible ${
                  idx > 0 ? 'pt-3 pb-1' : 'py-1'
                }`}
              >
                {group.heading}
              </span>
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex w-full items-center gap-2.5 rounded-sm px-3 py-2 text-left font-label text-label-md transition-colors ${
                      isActive
                        ? 'bg-midnight-navy text-pure-white'
                        : 'text-navy-70 hover:bg-light-surface'
                    }`
                  }
                >
                  <span
                    className="material-symbols-outlined text-title-md"
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </aside>

        {/* Mobile Quick Top Switcher */}
        <div className="grid grid-cols-2 gap-gutter-sm px-gutter-md pt-gutter-md lg:hidden">
          <Link
            to="/admin/check-in"
            className={`rounded-sm py-2 px-3 text-center font-label text-label-sm uppercase ${
              location.pathname === '/admin/check-in' ||
              location.pathname === '/admin'
                ? 'bg-midnight-navy text-pure-white'
                : 'border border-border-hairline bg-pure-white text-navy-70'
            }`}
          >
            Overview &amp; QR
          </Link>
          <Link
            to="/admin/registrations"
            className={`rounded-sm py-2 px-3 text-center font-label text-label-sm uppercase ${
              location.pathname === '/admin/registrations'
                ? 'bg-midnight-navy text-pure-white'
                : 'border border-border-hairline bg-pure-white text-navy-70'
            }`}
          >
            ID Review Queue
          </Link>
        </div>

        {/* Main Workspace */}
        <main id="admin-main-content" className="admin-workspace-main flex-1 p-gutter-md lg:p-gutter-xl" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
