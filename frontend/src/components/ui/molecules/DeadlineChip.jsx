import { CalendarClock } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { deadlineLabel, isOverdue } from '../../../utils/dateUtils';

export function DeadlineChip({ dueDate, className, showLabel = true }) {
  const overdue = isOverdue(dueDate);
  const label = deadlineLabel(dueDate);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset',
        overdue
          ? 'bg-rose-50 text-rose-700 ring-rose-200/70'
          : 'bg-slate-50 text-ink-600 ring-slate-200/80',
        className,
      )}
    >
      <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
      {showLabel ? label : null}
    </span>
  );
}
