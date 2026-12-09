import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatPaiseToINR } from '@/lib/format';
import { requireSupabase } from '@/services/supabase';

type DashboardRow = {
  registration_id: string;
  registration_code: string;
  full_name: string;
  email: string;
  institution_type: 'SRM' | 'NON_SRM';
  institution_name: string;
  amount_paise: number | null;
  registration_status: 'PENDING' | 'CONFIRMED' | 'FAILED' | 'CANCELLED' | 'REFUNDED';
  created_at: string;
  event_title: string;
  event_slug: string;
  venue: string | null;
  starts_at: string | null;
  ends_at: string | null;
  payment_status: 'CREATED' | 'AUTHORIZED' | 'CAPTURED' | 'FAILED' | 'REFUNDED' | null;
  payment_amount_paise: number | null;
  payment_currency: string | null;
  qr_token: string | null;
  checked_in: boolean | null;
  checked_in_at: string | null;
  reservation_expires_at: string | null;
};

export function ParticipantDashboardPage() {
  useDocumentTitle('Delegate Dashboard');
  const navigate = useNavigate();
  const [rows, setRows] = useState<DashboardRow[]>([]);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      try {
        const client = requireSupabase();
        const { data: sessionData, error: sessionError } = await client.auth.getSession();
        if (sessionError) throw sessionError;
        const session = sessionData.session;
        if (!session) {
          if (active) setSignedIn(false);
          return;
        }
        const { data: userData, error: userError } = await client.auth.getUser();
        if (userError) throw userError;
        if (active) {
          setSignedIn(true);
          setEmail(userData.user.email ?? '');
        }

        // This security-invoker view and RLS return only this user's safe dashboard fields.
        const { data, error: queryError } = await client
          .from('participant_dashboard')
          .select('registration_id,registration_code,full_name,email,institution_type,institution_name,amount_paise,registration_status,created_at,event_title,event_slug,venue,starts_at,ends_at,payment_status,payment_amount_paise,payment_currency,qr_token,checked_in,checked_in_at,reservation_expires_at')
          .order('created_at', { ascending: false });
        if (queryError) throw queryError;
        if (active) setRows((data ?? []) as DashboardRow[]);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load your registrations.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadDashboard();
    return () => { active = false; };
  }, []);

  const handleSignOut = async () => {
    await requireSupabase().auth.signOut();
    navigate('/login', { replace: true });
  };

  return (
    <section className="mx-auto flex w-full max-w-[1120px] flex-col gap-gutter-xl px-gutter-md py-section lg:px-gutter-lg">
      <header className="flex flex-wrap items-end justify-between gap-gutter-md border-b border-antique-gold/40 pb-gutter-lg">
        <div>
          <span className="font-label text-label-md uppercase text-navy-70">Participant Portal</span>
          <h1 className="mt-1 font-headline text-display-sm text-midnight-navy">Delegate Dashboard</h1>
          {signedIn ? <p className="mt-2 font-body text-body-md text-slate-accessible">Signed in as {email}</p> : null}
        </div>
        {signedIn ? (
          <button type="button" onClick={handleSignOut} className="rounded-sm border border-midnight-navy px-gutter-md py-2 font-label text-label-md uppercase text-midnight-navy hover:bg-ice-blue/40">Sign out</button>
        ) : null}
      </header>

      {loading ? <p role="status" className="font-body text-body-md text-slate-accessible">Loading your registration…</p> : null}
      {!loading && !signedIn ? (
        <div className="flex flex-col gap-gutter-md rounded-sm border border-antique-gold bg-pure-white p-gutter-xl">
          <h2 className="font-headline text-headline-md text-midnight-navy">Sign in to view your registration</h2>
          <p className="font-body text-body-md text-slate-accessible">Your dashboard is private. Use the email address you verified during registration.</p>
          <Link to="/login" className="self-start rounded-sm bg-midnight-navy px-gutter-lg py-3 font-label text-label-lg uppercase text-pure-white">Sign in with email OTP →</Link>
        </div>
      ) : null}
      {error ? <div role="alert" className="rounded-sm border border-error bg-error/10 p-gutter-md font-body text-body-md text-error">{error}</div> : null}
      {!loading && signedIn && !error && rows.length === 0 ? (
        <div className="flex flex-col gap-gutter-md rounded-sm border border-border-hairline bg-pure-white p-gutter-xl">
          <h2 className="font-headline text-headline-md text-midnight-navy">No registrations found</h2>
          <p className="font-body text-body-md text-slate-accessible">This email does not have a registration yet. Start an application when event registration is open.</p>
          <Link to="/register" className="self-start rounded-sm bg-midnight-navy px-gutter-lg py-3 font-label text-label-lg uppercase text-pure-white">View open events →</Link>
        </div>
      ) : null}

      {rows.map((row) => {
        const expired = row.registration_status === 'PENDING' && !!row.reservation_expires_at
          && Date.parse(row.reservation_expires_at) <= Date.now();
        const visibleStatus = expired ? 'HOLD EXPIRED' : row.registration_status;
        return (
          <article key={row.registration_id} className="flex flex-col gap-gutter-lg rounded-sm border border-antique-gold/60 bg-pure-white p-gutter-xl">
            <div className="flex flex-wrap items-start justify-between gap-gutter-md border-b border-border-hairline pb-gutter-md">
              <div>
                <span className="font-label text-label-sm uppercase text-navy-70">{row.registration_code}</span>
                <h2 className="mt-1 font-headline text-headline-md text-midnight-navy">{row.event_title}</h2>
              </div>
              <span className={`rounded-sm px-3 py-1 font-label text-label-sm uppercase ${expired || row.registration_status === 'CANCELLED' ? 'bg-error/10 text-error' : row.registration_status === 'CONFIRMED' ? 'bg-success/15 text-success' : 'bg-ice-blue text-midnight-navy'}`}>
                {visibleStatus}
              </span>
            </div>
            <dl className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
              <div><dt className="font-label text-label-sm uppercase text-slate-accessible">Delegate</dt><dd className="font-title text-title-md text-midnight-navy">{row.full_name}</dd></div>
              <div><dt className="font-label text-label-sm uppercase text-slate-accessible">Institution</dt><dd className="font-title text-title-md text-midnight-navy">{row.institution_name} ({row.institution_type})</dd></div>
              <div><dt className="font-label text-label-sm uppercase text-slate-accessible">Registration fee</dt><dd className="font-title text-title-md text-midnight-navy">{row.amount_paise == null ? 'To be announced' : formatPaiseToINR(row.amount_paise)}</dd></div>
              <div><dt className="font-label text-label-sm uppercase text-slate-accessible">Payment</dt><dd className="font-title text-title-md text-midnight-navy">{row.payment_status ?? 'Not started'}</dd></div>
              {row.registration_status === 'PENDING' && !expired && row.reservation_expires_at ? (
                <div className="sm:col-span-2"><dt className="font-label text-label-sm uppercase text-slate-accessible">Seat held until</dt><dd className="font-title text-title-md text-midnight-navy">{new Date(row.reservation_expires_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</dd></div>
              ) : null}
              {row.venue ? <div><dt className="font-label text-label-sm uppercase text-slate-accessible">Venue</dt><dd className="font-title text-title-md text-midnight-navy">{row.venue}</dd></div> : null}
              {row.qr_token ? <div><dt className="font-label text-label-sm uppercase text-slate-accessible">Entry pass</dt><dd className="font-title text-title-md text-midnight-navy">Pass issued</dd></div> : null}
            </dl>
            {expired ? <p className="rounded-sm border border-error/40 bg-error/5 p-gutter-md font-body text-body-md text-error">The 15-minute unpaid hold expired. A new application may be started if the event still has space.</p> : null}
            {row.payment_status == null && !expired ? <p className="rounded-sm border border-antique-gold/50 bg-light-surface p-gutter-md font-body text-body-md text-midnight-navy">Payment checkout will be connected in the next milestone. No payment has been taken.</p> : null}
          </article>
        );
      })}
    </section>
  );
}
