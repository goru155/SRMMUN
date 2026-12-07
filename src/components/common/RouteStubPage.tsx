import { Link } from 'react-router-dom';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export interface RouteStubPageProps {
  title: string;
  routePath: string;
  milestone: string;
  description: string;
  nextLinks?: Array<{ label: string; to: string }>;
}

export function RouteStubPage({
  title,
  routePath,
  milestone,
  description,
  nextLinks = [],
}: RouteStubPageProps) {
  useDocumentTitle(title);

  return (
    <section className="mx-auto max-w-[1360px] px-gutter-md py-section lg:px-gutter-lg">
      <div className="rounded-sm border border-border-hairline bg-pure-white p-gutter-xl">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <span className="rounded-sm border border-antique-gold/60 bg-midnight-navy px-3 py-1 font-label text-label-sm uppercase text-antique-gold">
            {milestone}
          </span>
          <span className="rounded-sm border border-border-hairline bg-light-surface px-3 py-1 font-mono text-xs text-slate-accessible">
            {routePath}
          </span>
        </div>

        <h1 className="mt-4 font-display text-display-md text-midnight-navy">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl font-body text-body-md text-light-on-surface-variant">
          {description}
        </p>

        {nextLinks.length > 0 ? (
          <div className="mt-6 flex flex-wrap gap-gutter-md">
            {nextLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="inline-flex min-h-10 items-center rounded-sm border border-antique-gold bg-midnight-navy px-gutter-lg py-2 font-label text-label-md uppercase text-pure-white transition-colors hover:bg-navy-80"
              >
                {link.label}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
