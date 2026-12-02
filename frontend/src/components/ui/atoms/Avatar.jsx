import { cn } from '../../../utils/cn';
import { initials } from '../../../utils/formatters';

const sizes = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
};

export function Avatar({ name = '', className, size = 'md' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full bg-brand-gradient font-semibold text-white shadow-sm ring-2 ring-white/70',
        sizes[size],
        className,
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
