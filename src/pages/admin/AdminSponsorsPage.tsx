import { useState } from 'react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

interface SponsorRow {
  id: string;
  name: string;
  slotMeta: string;
  active: boolean;
}

const INITIAL_SPONSORS: SponsorRow[] = [
  {
    id: 'sp-1',
    name: '[Title Partner Placeholder]',
    slotMeta: 'Tier: Title Sponsor • Slot: Homepage & Pass Footer',
    active: true,
  },
  {
    id: 'sp-2',
    name: '[Knowledge Partner Placeholder]',
    slotMeta: 'Tier: Gold Partner • Slot: Sponsors Page',
    active: false,
  },
];

export function AdminSponsorsPage() {
  useDocumentTitle('Staff Console — Sponsors & Ads');
  const [sponsors, setSponsors] = useState(INITIAL_SPONSORS);

  const toggleSponsor = (id: string) => {
    setSponsors((prev) =>
      prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s)),
    );
  };

  return (
    <section className="flex flex-col gap-gutter-md rounded-sm border border-border-hairline bg-pure-white p-gutter-lg lg:p-gutter-xl">
      <div className="border-b border-border-hairline pb-gutter-md">
        <h1 className="font-headline text-headline-md text-midnight-navy">
          Sponsors &amp; Placement Slots
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Control sponsor tiers, approved logos, advertisement campaign dates,
          and placement ordering.
        </p>
      </div>

      <div className="divide-y divide-border-hairline">
        {sponsors.map((sponsor) => (
          <div
            key={sponsor.id}
            className="flex items-center justify-between gap-4 py-3"
          >
            <div>
              <p className="font-title text-title-md text-midnight-navy">
                {sponsor.name}
              </p>
              <p className="font-body text-label-md text-slate-accessible">
                {sponsor.slotMeta}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleSponsor(sponsor.id)}
              className={`rounded-sm px-3 py-1.5 font-label text-label-sm uppercase ${
                sponsor.active
                  ? 'bg-success text-on-success'
                  : 'bg-warning text-on-warning'
              }`}
            >
              {sponsor.active ? 'Active' : 'Draft'}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
