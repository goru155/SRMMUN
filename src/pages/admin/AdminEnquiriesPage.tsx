import { useState } from 'react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

interface EnquiryRow {
  id: string;
  title: string;
  senderMeta: string;
  resolved: boolean;
}

export function AdminEnquiriesPage() {
  useDocumentTitle('Staff Console — Enquiries');
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([
    {
      id: 'enq-1',
      title: 'Delegation Fee Waiver Query — [University Placeholder]',
      senderMeta: 'From: faculty.advisor@university.edu • Received [UTC Placeholder]',
      resolved: false,
    },
    {
      id: 'enq-2',
      title: 'Non-SRM ID Upload Format Question',
      senderMeta: 'From: delegate@college.edu • Received [UTC Placeholder]',
      resolved: true,
    },
  ]);

  const markResolved = (id: string) => {
    setEnquiries((prev) =>
      prev.map((item) => (item.id === id ? { ...item, resolved: true } : item)),
    );
  };

  return (
    <section className="flex flex-col gap-gutter-md rounded-sm border border-border-hairline bg-pure-white p-gutter-lg lg:p-gutter-xl">
      <h1 className="font-headline text-headline-md text-midnight-navy">
        Delegate &amp; Faculty Enquiries
      </h1>

      <div className="divide-y divide-border-hairline">
        {enquiries.map((item) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-4 py-3"
          >
            <div>
              <p className="font-title text-title-md text-midnight-navy">
                {item.title}
              </p>
              <p className="font-body text-label-md text-slate-accessible">
                {item.senderMeta}
              </p>
            </div>
            {item.resolved ? (
              <span className="rounded-sm bg-success px-2.5 py-1 font-label text-label-sm uppercase text-on-success">
                Resolved
              </span>
            ) : (
              <button
                type="button"
                onClick={() => markResolved(item.id)}
                className="rounded-sm bg-midnight-navy px-3 py-1.5 font-label text-label-sm uppercase text-pure-white hover:bg-navy-80"
              >
                Mark Resolved
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
