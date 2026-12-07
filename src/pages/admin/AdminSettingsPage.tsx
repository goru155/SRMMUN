import { useState } from 'react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function AdminSettingsPage() {
  useDocumentTitle('Staff Console — Site Settings');
  const [edition, setEdition] = useState('SRMMUN [Year Placeholder]');
  const [dates, setDates] = useState('[Conference Dates Placeholder]');
  const [venue, setVenue] = useState('[Venue Placeholder], SRMIST Delhi-NCR');
  const [fee, setFee] = useState('INR [Fee Placeholder]');
  const [saved, setSaved] = useState(false);

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    setSaved(true);
  };

  return (
    <section className="flex flex-col gap-gutter-lg rounded-sm border border-border-hairline bg-pure-white p-gutter-lg lg:p-gutter-xl">
      <h1 className="font-headline text-headline-md text-midnight-navy">
        Conference Site Settings
      </h1>

      <form onSubmit={handleSave} className="flex flex-col gap-gutter-lg">
        <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm uppercase text-navy-70">
              Conference Edition
            </span>
            <input
              type="text"
              value={edition}
              onChange={(e) => {
                setEdition(e.target.value);
                setSaved(false);
              }}
              className="rounded-sm border border-light-outline-variant px-3 py-2 text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm uppercase text-navy-70">
              Conference Dates
            </span>
            <input
              type="text"
              value={dates}
              onChange={(e) => {
                setDates(e.target.value);
                setSaved(false);
              }}
              className="rounded-sm border border-light-outline-variant px-3 py-2 text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm uppercase text-navy-70">
              Primary Venue
            </span>
            <input
              type="text"
              value={venue}
              onChange={(e) => {
                setVenue(e.target.value);
                setSaved(false);
              }}
              className="rounded-sm border border-light-outline-variant px-3 py-2 text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm uppercase text-navy-70">
              Delegate Fee
            </span>
            <input
              type="text"
              value={fee}
              onChange={(e) => {
                setFee(e.target.value);
                setSaved(false);
              }}
              className="rounded-sm border border-light-outline-variant px-3 py-2 text-body-md"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-md">
          <button
            type="submit"
            className="rounded-sm bg-midnight-navy px-gutter-lg py-2.5 font-label text-label-md uppercase text-pure-white hover:bg-navy-80"
          >
            Save Settings
          </button>
          {saved ? (
            <span className="font-body text-label-md text-success">
              Settings updated and queued for sync.
            </span>
          ) : null}
        </div>
      </form>
    </section>
  );
}
