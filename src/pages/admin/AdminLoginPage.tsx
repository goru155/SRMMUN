import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { isValidEmail } from '@/lib/validation';
import { BRAND_ASSETS } from '@/services/seedData';

export function AdminLoginPage() {
  useDocumentTitle('Staff Admin Sign-In');
  const navigate = useNavigate();

  const [email, setEmail] = useState('secretariat@srmmun.org');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [crestError, setCrestError] = useState(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!isValidEmail(email)) {
      setError('Enter a valid staff email address.');
      return;
    }
    if (password.length < 6) {
      setError('Enter your staff password (preview accepts any 6+ characters).');
      return;
    }

    // Milestone 3 & 6 will authenticate via Supabase Auth + MFA + profiles RBAC.
    navigate('/admin');
  };

  return (
    <div className="flex min-h-screen flex-col bg-light-surface text-light-on-surface">
      <header className="border-b border-antique-gold/40 bg-midnight-navy text-pure-white">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between px-gutter-md lg:h-20 lg:px-gutter-lg">
          <Link to="/" className="flex items-center gap-gutter-sm">
            <div className="rounded-sm bg-pure-white p-1">
              {!crestError ? (
                <img
                  src={BRAND_ASSETS.crestUrl}
                  alt="SRMMUN Crest"
                  onError={() => setCrestError(true)}
                  className="h-9 w-9 object-contain"
                />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center font-display text-xs font-bold text-midnight-navy">
                  SRM
                </div>
              )}
            </div>
            <div>
              <span className="font-headline text-title-md text-pure-white">
                SRMMUN Staff Console
              </span>
              <span className="block font-label text-label-sm uppercase text-antique-gold">
                Authorized Personnel Only
              </span>
            </div>
          </Link>

          <Link
            to="/"
            className="font-label text-label-md uppercase text-ice-blue hover:text-antique-gold"
          >
            ← Public Website
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-gutter-md py-section">
        <div className="flex w-full max-w-md flex-col gap-gutter-lg rounded-sm border border-antique-gold bg-pure-white p-gutter-xl">
          <div className="border-b border-border-hairline pb-gutter-md">
            <span className="font-label text-label-sm uppercase text-navy-70">
              Supabase Auth • Staff RBAC
            </span>
            <h1 className="mt-1 font-headline text-headline-lg text-midnight-navy">
              Organizing Staff Sign-In
            </h1>
            <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
              Public admin sign-up is disabled. Accounts are provisioned by the
              Super Admin with role-based permissions.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-midnight-navy">
                Staff Email *
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-sm border border-light-outline-variant bg-pure-white px-3 py-2.5 text-body-md text-midnight-navy"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-midnight-navy">
                Password *
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter staff password"
                className="rounded-sm border border-light-outline-variant bg-pure-white px-3 py-2.5 text-body-md text-midnight-navy"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-midnight-navy">
                Authenticator TOTP Code (If MFA Enabled)
              </span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={totpCode}
                onChange={(e) =>
                  setTotpCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))
                }
                placeholder="6-digit TOTP (optional in preview)"
                className="rounded-sm border border-light-outline-variant bg-pure-white px-3 py-2.5 text-body-md tabular-nums text-midnight-navy"
              />
            </label>

            {error ? (
              <div
                role="alert"
                className="rounded-sm border border-error bg-error/10 p-gutter-md font-body text-body-md text-error"
              >
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              data-component-type="button"
              className="mt-1 inline-flex items-center justify-center gap-gutter-sm rounded-sm bg-midnight-navy px-gutter-xl py-3 font-label text-label-lg uppercase text-pure-white transition-colors hover:bg-navy-80"
            >
              <span>Sign In to Staff Console</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                login
              </span>
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
