import { forwardRef } from 'react';
import { cn } from '../../../utils/cn';

export const Textarea = forwardRef(function Textarea({ className, invalid = false, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn('field-control min-h-[112px] resize-y', invalid && 'field-control-invalid', className)}
      {...props}
    />
  );
});
