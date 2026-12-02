import { forwardRef } from 'react';
import { cn } from '../../../utils/cn';

export const Select = forwardRef(function Select({ className, invalid = false, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn('field-control appearance-none pr-9', invalid && 'field-control-invalid', className)}
      {...props}
    >
      {children}
    </select>
  );
});
