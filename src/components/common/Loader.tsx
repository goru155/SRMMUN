export interface LoaderProps {
  label?: string;
  fullScreen?: boolean;
}

export function Loader({ label = 'Loading...', fullScreen = false }: LoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 text-slate-accessible ${
        fullScreen ? 'min-h-[60vh]' : 'py-10'
      }`}
    >
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-border-hairline border-t-antique-gold" />
      <p className="font-body text-body-md">{label}</p>
    </div>
  );
}
