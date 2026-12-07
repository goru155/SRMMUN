import { useState } from 'react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

type AuditFilter = 'all' | 'webhook' | 'rbac';

const AUDIT_ENTRIES = [
  {
    id: 'aud-1',
    category: 'webhook' as const,
    message: 'Webhook payment.captured reconciled idempotently',
    meta: 'UTC [Timestamp] • System',
  },
  {
    id: 'aud-2',
    category: 'rbac' as const,
    message: 'Signed URL issued for private College ID inspection',
    meta: 'UTC [Timestamp] • Staff RBAC',
  },
  {
    id: 'aud-3',
    category: 'rbac' as const,
    message:
      'Participant Pass re-issue request queued for delegate email dispatch',
    meta: 'UTC [Timestamp] • Pass Service',
  },
];

export function AdminAuditLogsPage() {
  useDocumentTitle('Staff Console — Audit Logs');
  const [filter, setFilter] = useState<AuditFilter>('all');

  const visibleEntries =
    filter === 'all'
      ? AUDIT_ENTRIES
      : AUDIT_ENTRIES.filter((entry) => entry.category === filter);

  return (
    <section className="flex flex-col gap-gutter-md rounded-sm border border-border-hairline bg-pure-white p-gutter-lg lg:p-gutter-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-hairline pb-gutter-md">
        <h1 className="font-headline text-headline-md text-midnight-navy">
          Immutable Staff Audit Trail
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { value: 'all', label: 'All' },
              { value: 'webhook', label: 'Webhooks' },
              { value: 'rbac', label: 'Staff RBAC' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.value}
              type="button"
              onClick={() => setFilter(btn.value)}
              className={`rounded-sm px-3 py-1 font-label text-label-sm uppercase ${
                filter === btn.value
                  ? 'bg-midnight-navy text-pure-white'
                  : 'border border-border-hairline bg-light-surface text-navy-70'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-border-hairline">
        {visibleEntries.map((entry) => (
          <div
            key={entry.id}
            className="flex flex-wrap items-center justify-between gap-2 py-3"
          >
            <span className="font-body text-body-md text-midnight-navy">
              {entry.message}
            </span>
            <span className="font-label text-label-sm tabular-nums text-slate-accessible">
              {entry.meta}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
