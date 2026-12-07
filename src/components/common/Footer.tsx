import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND_ASSETS, SEED_SITE_SETTINGS } from '@/services/seedData';

export function Footer() {
  const [crestError, setCrestError] = useState(false);

  return (
    <footer className="border-t border-antique-gold/40 bg-midnight-navy py-section text-ice-blue">
      <div className="mx-auto grid max-w-[1360px] grid-cols-12 gap-gutter-xl px-gutter-md lg:px-gutter-lg">
        <div className="col-span-12 flex flex-col gap-gutter-md lg:col-span-4">
          <div className="flex items-center gap-gutter-md">
            <div className="shrink-0 rounded-sm bg-pure-white p-1.5">
              {!crestError ? (
                <img
                  src={BRAND_ASSETS.crestUrl}
                  alt="SRMMUN Official Crest"
                  onError={() => setCrestError(true)}
                  className="h-12 w-12 object-contain"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center font-display text-sm font-bold text-midnight-navy">
                  SRM
                </div>
              )}
            </div>
            <div>
              <p className="font-headline text-headline-md text-pure-white">
                {SEED_SITE_SETTINGS.festName}
              </p>
              <p className="font-label text-label-md uppercase text-antique-gold">
                An Initiative by {SEED_SITE_SETTINGS.hostInstitution}
              </p>
            </div>
          </div>
          <p className="max-w-sm font-body text-body-md text-ice-blue/80">
            {SEED_SITE_SETTINGS.campusAddress}
          </p>
        </div>

        <div className="col-span-6 flex flex-col gap-gutter-sm lg:col-span-2">
          <p className="mb-1 font-label text-label-md uppercase text-antique-gold">
            Conference
          </p>
          <Link to="/about" className="text-body-md transition-colors hover:text-pure-white">
            About
          </Link>
          <Link to="/events" className="text-body-md transition-colors hover:text-pure-white">
            Committees
          </Link>
          <Link to="/schedule" className="text-body-md transition-colors hover:text-pure-white">
            Schedule
          </Link>
          <Link
            to="/about#secretariat-grid"
            className="text-body-md transition-colors hover:text-pure-white"
          >
            Secretariat
          </Link>
          <Link to="/sponsors" className="text-body-md transition-colors hover:text-pure-white">
            Sponsors
          </Link>
        </div>

        <div className="col-span-6 flex flex-col gap-gutter-sm lg:col-span-3">
          <p className="mb-1 font-label text-label-md uppercase text-antique-gold">
            Portals
          </p>
          <Link to="/register" className="text-body-md transition-colors hover:text-pure-white">
            Delegate Registration
          </Link>
          <Link to="/login" className="text-body-md transition-colors hover:text-pure-white">
            Participant OTP Login (/login)
          </Link>
          <Link to="/dashboard" className="text-body-md transition-colors hover:text-pure-white">
            Delegate Dashboard (/dashboard)
          </Link>
          <Link to="/admin/login" className="text-body-md transition-colors hover:text-pure-white">
            Staff &amp; Admin Portal (/admin/login)
          </Link>
        </div>

        <div className="col-span-12 flex flex-col gap-gutter-sm lg:col-span-3">
          <p className="mb-1 font-label text-label-md uppercase text-antique-gold">
            Enquiries
          </p>
          <p className="text-body-md">{SEED_SITE_SETTINGS.contactEmail}</p>
          <p className="text-body-md">{SEED_SITE_SETTINGS.contactPhone}</p>
          <div className="mt-2 flex items-center gap-gutter-md">
            <Link
              to="/contact"
              className="border-b border-antique-gold/60 pb-0.5 font-label text-label-md uppercase text-antique-gold hover:text-gold-tint"
            >
              Contact Desk
            </Link>
            <Link
              to="/faq"
              className="border-b border-antique-gold/60 pb-0.5 font-label text-label-md uppercase text-antique-gold hover:text-gold-tint"
            >
              Policy FAQ
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
