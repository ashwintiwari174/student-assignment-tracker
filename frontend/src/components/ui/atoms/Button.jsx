import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../../utils/cn';

const variants = {
  primary:
    'border border-white/10 bg-brand-gradient text-white shadow-glow hover:brightness-110 active:brightness-95',
  secondary:
    'border border-slate-200 bg-white text-ink-700 shadow-sm hover:border-slate-300 hover:bg-slate-50',
  outline:
    'border border-brand-200 bg-brand-50/70 text-brand-700 hover:bg-brand-100/80',
  ghost: 'text-ink-600 hover:bg-slate-100 hover:text-ink-900',
  danger: 'border border-rose-500/20 bg-rose-600 text-white shadow-sm hover:bg-rose-700',
};

const sizes = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-[15px] gap-2',
  icon: 'h-10 w-10 justify-center',
};

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', isLoading = false, className, children, disabled, leftIcon, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || isLoading}
      className={cn(
        'inline-flex select-none items-center justify-center rounded-xl font-medium transition-all duration-150',
        'disabled:cursor-not-allowed disabled:opacity-60',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : leftIcon}
      {children}
    </button>
  );
});
