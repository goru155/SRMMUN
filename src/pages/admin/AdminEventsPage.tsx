import { useState } from 'react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

interface AdminCouncilCard {
  id: string;
  name: string;
  seatsSummary: string;
  open: boolean;
}

const INITIAL_COUNCILS: AdminCouncilCard[] = [
  {
    id: 'unsc',
    name: 'UNSC — Security Council',
    seatsSummary: '42 / 60 Seats Filled • [Venue Placeholder]',
    open: true,
  },
  {
    id: 'disec',
    name: 'UNGA DISEC',
    seatsSummary: '58 / 80 Seats Filled • [Venue Placeholder]',
    open: true,
  },
  {
    id: 'aippm',
    name: 'AIPPM',
    seatsSummary: '26 / 60 Seats Filled • [Venue Placeholder]',
    open: true,
  },
  {
    id: 'unhrc',
    name: 'UNHRC',
    seatsSummary: '16 / 50 Seats Filled • [Venue Placeholder]',
    open: false,
  },
];

export function AdminEventsPage() {
  useDocumentTitle('Staff Console — Committees & Events');
  const [councils, setCouncils] = useState(INITIAL_COUNCILS);

  const toggleCouncil = (id: string) => {
    setCouncils((prev) =>
      prev.map((c) => (c.id === id ? { ...c, open: !c.open } : c)),
    );
  };

  return (
    <section className="flex flex-col gap-gutter-md rounded-sm border border-border-hairline bg-pure-white p-gutter-lg lg:p-gutter-xl">
      <div className="border-b border-border-hairline pb-gutter-md">
        <h1 className="font-headline text-headline-md text-midnight-navy">
          Committees &amp; Conference Events
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Manage atomic seat caps, fees, featured ordering, and council
          availability.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
        {councils.map((council) => (
          <div
            key={council.id}
            className="flex items-center justify-between gap-4 rounded-sm border border-border-hairline p-gutter-md"
          >
            <div>
              <h2 className="font-headline text-title-lg text-midnight-navy">
                {council.name}
              </h2>
              <p className="font-body text-label-md tabular-nums text-slate-accessible">
                {council.seatsSummary}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleCouncil(council.id)}
              className={`rounded-sm px-3 py-1.5 font-label text-label-sm uppercase ${
                council.open
                  ? 'bg-success text-on-success'
                  : 'bg-warning text-on-warning'
              }`}
            >
              {council.open ? 'Open' : 'Paused'}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
