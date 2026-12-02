import { cn } from '../../../utils/cn';

export function Label({ className, children, ...props }) {
  return (
    <label className={cn('field-label', className)} {...props}>
      {children}
    </label>
  );
}
