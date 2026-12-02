import { cn } from '../../../utils/cn';

export function Skeleton({ className }) {
  return <span className={cn('skeleton-block block h-4 w-full', className)} aria-hidden="true" />;
}
