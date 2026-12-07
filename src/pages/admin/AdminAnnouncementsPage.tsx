import { useState } from 'react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

interface Bulletin {
  id: string;
  text: string;
  live: boolean;
}

export function AdminAnnouncementsPage() {
  useDocumentTitle('Staff Console — Announcements');
  const [input, setInput] = useState('');
  const [bulletins, setBulletins] = useState<Bulletin[]>([
    {
      id: 'ann-1',
      text: 'Study guides for UNSC & UNGA DISEC are now live on the Committees page.',
      live: true,
    },
  ]);

  const handlePublish = (event: React.FormEvent) => {
    event.preventDefault();
    const clean = input.trim();
    if (!clean) return;
    setBulletins((prev) => [
      { id: `ann-${Date.now()}`, text: clean, live: true },
      ...prev,
    ]);
    setInput('');
  };

  return (
    <section className="flex flex-col gap-gutter-lg rounded-sm border border-border-hairline bg-pure-white p-gutter-lg lg:p-gutter-xl">
      <h1 className="font-headline text-headline-md text-midnight-navy">
        Delegate Announcements &amp; Bulletins
      </h1>

      <form onSubmit={handlePublish} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Publish a new conference bulletin..."
          className="flex-1 rounded-sm border border-light-outline-variant px-3 py-2.5 text-body-md"
        />
        <button
          type="submit"
          className="rounded-sm bg-midnight-navy px-gutter-lg py-2.5 font-label text-label-md uppercase text-pure-white hover:bg-navy-80"
        >
          Publish
        </button>
      </form>

      <ul className="divide-y divide-border-hairline">
        {bulletins.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-2 py-3"
          >
            <span className="font-body text-body-md text-midnight-navy">
              {item.text}
            </span>
            <span className="rounded-sm bg-success px-2.5 py-0.5 font-label text-label-sm uppercase text-on-success">
              {item.live ? 'Live' : 'Draft'}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
