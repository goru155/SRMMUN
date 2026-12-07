import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'navy' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-antique-gold text-midnight-navy border border-antique-gold hover:bg-gold-tint',
  secondary:
    'bg-transparent text-pure-white border border-antique-gold hover:bg-navy-80',
  navy:
    'bg-midnight-navy text-pure-white border border-midnight-navy hover:bg-navy-80',
  ghost:
    'bg-transparent text-navy-70 hover:text-midnight-navy hover:bg-ice-blue/50 border border-transparent',
  danger:
    'bg-error text-on-error hover:opacity-90 border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3.5 py-1.5 text-label-md uppercase font-label',
  md: 'min-h-11 px-5 py-2.5 text-label-md uppercase font-label',
  lg: 'min-h-12 px-7 py-3.5 text-label-lg uppercase font-label',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      data-component-type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-gutter-sm rounded-sm transition-colors duration-180 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : null}
      <span>{children}</span>
    </button>
  );
}
