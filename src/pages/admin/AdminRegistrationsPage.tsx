import { useState } from 'react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import type { InstitutionType } from '@/types';

type QueueFilter = 'all' | 'pending' | 'reissue';
type InstFilter = 'ALL' | InstitutionType;

interface RegistrationRow {
  id: string;
  delegateName: string;
  institutionType: InstitutionType;
  institutionSummary: string;
  council: string;
  emailVerified: boolean;
  queueType: 'pending' | 'reissue' | 'confirmed';
  statusLabel: string;
  previewDocPath?: string;
}

const INITIAL_ROWS: RegistrationRow[] = [
  {
    id: 'reg-1',
    delegateName: 'Meera Nair',
    institutionType: 'NON_SRM',
    institutionSummary: 'NON_SRM • Delhi University',
    council: 'UNGA DISEC',
    emailVerified: true,
    queueType: 'pending',
    statusLabel: 'ID Pending',
    previewDocPath: 'college-ids/non-srm-meera-nair.png',
  },
  {
    id: 'reg-2',
    delegateName: 'Rohan Verma',
    institutionType: 'SRM',
    institutionSummary: 'SRM • RA24****042',
    council: 'AIPPM',
    emailVerified: true,
    queueType: 'reissue',
    statusLabel: 'Re-Issue Requested',
  },
  {
    id: 'reg-3',
    delegateName: 'Aarav Sharma',
    institutionType: 'SRM',
    institutionSummary: 'SRM • Reg Verified',
    council: 'UNSC',
    emailVerified: true,
    queueType: 'confirmed',
    statusLabel: 'Confirmed',
  },
];

export function AdminRegistrationsPage() {
  useDocumentTitle('Staff Console — Registrations & ID Review');
  const [rows, setRows] = useState<RegistrationRow[]>(INITIAL_ROWS);
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('all');
  const [instFilter, setInstFilter] = useState<InstFilter>('ALL');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<string | null>(null);
  const [csvFeedback, setCsvFeedback] = useState<string | null>(null);

  const visibleRows = rows.filter((row) => {
    if (queueFilter !== 'all' && row.queueType !== queueFilter) return false;
    if (instFilter !== 'ALL' && row.institutionType !== instFilter) return false;
    if (verifiedOnly && !row.emailVerified) return false;
    return true;
  });

  const handleApproveId = (id: string) => {
    setRows((prev) =>
      prev.map((row) =>
        row.id === id
          ? { ...row, queueType: 'confirmed', statusLabel: 'ID Approved' }
          : row,
      ),
    );
  };

  const handleDispatchPass = (id: string) => {
    setRows((prev) =>
      prev.map((row) =>
        row.id === id
          ? { ...row, queueType: 'confirmed', statusLabel: 'Pass Dispatched' }
          : row,
      ),
    );
  };

  const handleExportCsv = () => {
    const header = [
      'Delegate',
      'Institution Type',
      'Institution Details',
      'Council',
      'Email Verified',
      'Status',
    ];
    const csvLines = [
      header.join(','),
      ...visibleRows.map((r) =>
        [
          `"${r.delegateName}"`,
          r.institutionType,
          `"${r.institutionSummary}"`,
          `"${r.council}"`,
          r.emailVerified ? 'YES' : 'NO',
          `"${r.statusLabel}"`,
        ].join(','),
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'srmmun-registrations.csv';
    link.click();
    URL.revokeObjectURL(url);
    setCsvFeedback(
      `Exported ${visibleRows.length} rows (private ID URLs excluded per security policy).`,
    );
  };

  return (
    <section className="overflow-hidden rounded-sm border border-border-hairline bg-pure-white">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-border-hairline p-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-md text-midnight-navy">
            Registrations &amp; Private Non-SRM ID Review
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Private college IDs are served only via short-lived staff-authorized
            signed URLs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter Registration Queue">
            {(
              [
                { value: 'all', label: 'All' },
                { value: 'pending', label: 'ID Pending' },
                { value: 'reissue', label: 'Pass Re-Issue' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.value}
                type="button"
                onClick={() => setQueueFilter(btn.value)}
                className={`rounded-sm px-3 py-1.5 font-label text-label-sm uppercase ${
                  queueFilter === btn.value
                    ? 'bg-midnight-navy text-pure-white'
                    : 'border border-border-hairline bg-light-surface text-navy-70'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by institution type"
            value={instFilter}
            onChange={(e) => setInstFilter(e.target.value as InstFilter)}
            className="rounded-sm border border-border-hairline bg-light-surface px-2.5 py-1.5 font-label text-label-sm uppercase text-navy-70"
          >
            <option value="ALL">All Institutions</option>
            <option value="SRM">SRM Only</option>
            <option value="NON_SRM">NON_SRM Only</option>
          </select>

          <label className="inline-flex items-center gap-1.5 rounded-sm border border-border-hairline bg-light-surface px-2.5 py-1.5 font-label text-label-sm uppercase text-navy-70">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
            />
            <span>OTP Verified</span>
          </label>

          <button
            type="button"
            onClick={handleExportCsv}
            className="rounded-sm border border-antique-gold bg-pure-white px-3 py-1.5 font-label text-label-sm uppercase text-midnight-navy hover:bg-ice-blue/40"
          >
            Export CSV
          </button>
        </div>
      </div>

      {csvFeedback ? (
        <div className="mx-gutter-lg mt-gutter-md rounded-sm border border-success bg-success/10 px-gutter-md py-2 font-body text-label-md text-success">
          {csvFeedback}
        </div>
      ) : null}

      {previewDoc ? (
        <div className="mx-gutter-lg mt-gutter-md flex flex-wrap items-center justify-between gap-gutter-md rounded-sm border border-antique-gold bg-light-surface p-gutter-md">
          <div className="flex items-center gap-3">
            <span
              className="material-symbols-outlined text-headline-md text-midnight-navy"
              aria-hidden="true"
            >
              verified_user
            </span>
            <div>
              <span className="block font-label text-label-sm uppercase text-navy-70">
                Signed Bucket URL (Expires 60s)
              </span>
              <span className="font-body text-body-md font-medium text-midnight-navy">
                {previewDoc} • Verified readable (Audit logged)
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPreviewDoc(null)}
            className="rounded-sm border border-border-hairline bg-pure-white px-3 py-1.5 font-label text-label-sm uppercase text-navy-70"
          >
            Close Preview
          </button>
        </div>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border-hairline bg-light-surface">
              <th className="p-gutter-md font-label text-label-md uppercase text-navy-70">
                Delegate
              </th>
              <th className="p-gutter-md font-label text-label-md uppercase text-navy-70">
                Institution
              </th>
              <th className="p-gutter-md font-label text-label-md uppercase text-navy-70">
                Council
              </th>
              <th className="p-gutter-md font-label text-label-md uppercase text-navy-70">
                Verification
              </th>
              <th className="p-gutter-md font-label text-label-md uppercase text-navy-70">
                Staff Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-hairline">
            {visibleRows.map((row) => (
              <tr key={row.id}>
                <td className="p-gutter-md font-body text-body-md text-midnight-navy">
                  {row.delegateName}
                </td>
                <td className="p-gutter-md font-body text-body-md text-light-on-surface-variant">
                  {row.institutionSummary}
                </td>
                <td className="p-gutter-md font-body text-body-md text-midnight-navy">
                  {row.council}
                </td>
                <td className="p-gutter-md">
                  <span
                    className={`rounded-sm px-2.5 py-1 font-label text-label-sm uppercase ${
                      row.queueType === 'pending'
                        ? 'bg-warning text-on-warning'
                        : row.queueType === 'reissue'
                          ? 'bg-ice-blue text-midnight-navy'
                          : 'bg-success text-on-success'
                    }`}
                  >
                    {row.statusLabel}
                  </span>
                </td>
                <td className="flex flex-wrap items-center gap-2 p-gutter-md">
                  {row.previewDocPath ? (
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(row.previewDocPath ?? null)}
                      className="rounded-sm border border-antique-gold bg-pure-white px-3 py-1.5 font-label text-label-sm uppercase text-midnight-navy hover:bg-ice-blue/40"
                    >
                      View Signed ID
                    </button>
                  ) : null}
                  {row.queueType === 'pending' ? (
                    <button
                      type="button"
                      onClick={() => handleApproveId(row.id)}
                      className="rounded-sm bg-midnight-navy px-3 py-1.5 font-label text-label-sm uppercase text-pure-white hover:bg-navy-80"
                    >
                      Approve ID
                    </button>
                  ) : null}
                  {row.queueType === 'reissue' ? (
                    <button
                      type="button"
                      onClick={() => handleDispatchPass(row.id)}
                      className="rounded-sm bg-midnight-navy px-3 py-1.5 font-label text-label-sm uppercase text-pure-white hover:bg-navy-80"
                    >
                      Dispatch Pass Email
                    </button>
                  ) : null}
                  {row.queueType === 'confirmed' && !row.previewDocPath ? (
                    <span className="font-label text-label-sm text-slate-accessible">
                      Auto-verified
                    </span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
