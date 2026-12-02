import { forwardRef } from 'react';
import { cn } from '../../../utils/cn';

export const Input = forwardRef(function Input(
  { className, invalid = false, leftIcon, rightSlot, ...props },
  ref,
) {
  return (
    <div className="relative">
      {leftIcon ? (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400">
          {leftIcon}
        </span>
      ) : null}
      <input
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn(
          'field-control',
          leftIcon && 'pl-10',
          rightSlot && 'pr-10',
          invalid && 'field-control-invalid',
          className,
        )}
        {...props}
      />
      {rightSlot ? (
        <span className="absolute right-3 top-1/2 -translate-y-1/2">{rightSlot}</span>
      ) : null}
    </div>
  );
});
