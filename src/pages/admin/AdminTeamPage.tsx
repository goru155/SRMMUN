import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const STAFF_MEMBERS = [
  {
    email: 'secretariat@srmmun.org',
    role: 'Super Admin',
    mfa: 'TOTP Active',
    status: 'Active',
  },
  {
    email: 'gate.desk@srmmun.org',
    role: 'Registration Team',
    mfa: 'TOTP Active',
    status: 'Active',
  },
  {
    email: 'finance@srmmun.org',
    role: 'Finance Team',
    mfa: 'TOTP Active',
    status: 'Active',
  },
  {
    email: 'outreach@srmmun.org',
    role: 'Marketing Team',
    mfa: 'TOTP Pending',
    status: 'Active',
  },
] as const;

export function AdminTeamPage() {
  useDocumentTitle('Staff Console — Team Access & RBAC');

  return (
    <section className="flex flex-col gap-gutter-md rounded-sm border border-border-hairline bg-pure-white p-gutter-lg lg:p-gutter-xl">
      <div className="border-b border-border-hairline pb-gutter-md">
        <h1 className="font-headline text-headline-md text-midnight-navy">
          Team Access &amp; Staff RBAC
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Staff accounts are provisioned by Super Admin; permissions are enforced
          via Supabase RLS and Edge Functions.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border-hairline bg-light-surface">
              <th className="p-gutter-md font-label text-label-md uppercase text-navy-70">
                Staff Member
              </th>
              <th className="p-gutter-md font-label text-label-md uppercase text-navy-70">
                Role
              </th>
              <th className="p-gutter-md font-label text-label-md uppercase text-navy-70">
                MFA
              </th>
              <th className="p-gutter-md font-label text-label-md uppercase text-navy-70">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-hairline">
            {STAFF_MEMBERS.map((member) => (
              <tr key={member.email}>
                <td className="p-gutter-md font-body text-body-md text-midnight-navy">
                  {member.email}
                </td>
                <td className="p-gutter-md font-label text-label-sm uppercase text-navy-70">
                  {member.role}
                </td>
                <td className="p-gutter-md">
                  <span
                    className={`rounded-sm px-2 py-0.5 font-label text-label-sm uppercase ${
                      member.mfa === 'TOTP Active'
                        ? 'bg-success text-on-success'
                        : 'bg-warning text-on-warning'
                    }`}
                  >
                    {member.mfa}
                  </span>
                </td>
                <td className="p-gutter-md font-label text-label-sm uppercase text-midnight-navy">
                  {member.status}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
