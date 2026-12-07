import { useState } from 'react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

interface PaymentRow {
  orderId: string;
  delegate: string;
  amountLabel: string;
  status: 'Captured' | 'Pending Capture';
}

const INITIAL_PAYMENTS: PaymentRow[] = [
  {
    orderId: 'order_sim_9021',
    delegate: 'Aarav Sharma',
    amountLabel: 'INR [Fee Placeholder]',
    status: 'Captured',
  },
  {
    orderId: 'order_sim_9022',
    delegate: 'Meera Nair',
    amountLabel: 'INR [Fee Placeholder]',
    status: 'Pending Capture',
  },
];

export function AdminPaymentsPage() {
  useDocumentTitle('Staff Console — Payments & Reconciliation');
  const [rows, setRows] = useState<PaymentRow[]>(INITIAL_PAYMENTS);
  const [notice, setNotice] = useState<string | null>(null);

  const handleReconcile = (orderId: string) => {
    setRows((prev) =>
      prev.map((row) =>
        row.orderId === orderId ? { ...row, status: 'Captured' } : row,
      ),
    );
    setNotice(
      `Reconciliation check queued for ${orderId}. Refunds are restricted to Finance Team & Super Admin with audit logging.`,
    );
  };

  return (
    <section className="overflow-hidden rounded-sm border border-border-hairline bg-pure-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-hairline p-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-md text-midnight-navy">
            Payments &amp; Razorpay Settlement Ledger
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Webhook-verified delegate fee captures and idempotent
            reconciliation.
          </p>
        </div>
        <span className="rounded-sm bg-success px-3 py-1 font-label text-label-sm uppercase text-on-success">
          Webhook Active
        </span>
      </div>

      {notice ? (
        <div className="mx-gutter-lg mt-gutter-md rounded-sm border border-antique-gold bg-light-surface px-gutter-md py-2 font-body text-label-md text-midnight-navy">
          {notice}
        </div>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border-hairline bg-light-surface">
              <th className="p-gutter-md font-label text-label-md uppercase text-navy-70">
                Order ID
              </th>
              <th className="p-gutter-md font-label text-label-md uppercase text-navy-70">
                Delegate
              </th>
              <th className="p-gutter-md font-label text-label-md uppercase text-navy-70">
                Amount
              </th>
              <th className="p-gutter-md font-label text-label-md uppercase text-navy-70">
                Status
              </th>
              <th className="p-gutter-md font-label text-label-md uppercase text-navy-70">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-hairline">
            {rows.map((row) => (
              <tr key={row.orderId}>
                <td className="p-gutter-md font-label text-label-md tabular-nums text-midnight-navy">
                  {row.orderId}
                </td>
                <td className="p-gutter-md font-body text-body-md text-midnight-navy">
                  {row.delegate}
                </td>
                <td className="p-gutter-md font-body text-body-md tabular-nums text-midnight-navy">
                  {row.amountLabel}
                </td>
                <td className="p-gutter-md">
                  <span
                    className={`rounded-sm px-2.5 py-1 font-label text-label-sm uppercase ${
                      row.status === 'Captured'
                        ? 'bg-success text-on-success'
                        : 'bg-warning text-on-warning'
                    }`}
                  >
                    {row.status}
                  </span>
                </td>
                <td className="p-gutter-md">
                  <button
                    type="button"
                    onClick={() => handleReconcile(row.orderId)}
                    className={`rounded-sm px-3 py-1.5 font-label text-label-sm uppercase ${
                      row.status === 'Captured'
                        ? 'border border-antique-gold text-midnight-navy hover:bg-ice-blue/40'
                        : 'bg-midnight-navy text-pure-white hover:bg-navy-80'
                    }`}
                  >
                    {row.status === 'Captured'
                      ? 'Verify Receipt'
                      : 'Re-check Webhook'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
