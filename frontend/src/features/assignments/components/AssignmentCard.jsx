import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Layers } from 'lucide-react';
import { Badge } from '../../../components/ui/atoms/Badge';
import { DeadlineChip } from '../../../components/ui/molecules/DeadlineChip';
import { StatusBadge } from '../../../components/ui/molecules/StatusBadge';
import { truncate } from '../../../utils/formatters';
import { formatDate } from '../../../utils/dateUtils';

export function AssignmentCard({ assignment, to, submitted = false }) {
  return (
    <Link
      to={to}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift"
    >
      <div className="pointer-events-none absolute inset-x-0 -top-24 h-32 bg-gradient-to-b from-brand-100/40 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={assignment.status} />
          {submitted ? (
            <Badge tone="success" dot>
              Submitted
            </Badge>
          ) : null}
        </div>
        <ArrowUpRight className="h-4 w-4 text-ink-300 transition group-hover:text-brand-500" aria-hidden="true" />
      </div>

      <h3 className="relative mt-3 line-clamp-2 font-display text-base font-semibold text-ink-900 group-hover:text-brand-700">
        {assignment.title}
      </h3>
      <p className="relative mt-1.5 line-clamp-2 text-sm text-ink-500">
        {truncate(assignment.description || '', 150)}
      </p>

      <div className="relative mt-4 flex flex-wrap items-center gap-2 text-xs text-ink-500">
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1 ring-1 ring-inset ring-slate-200/80">
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          {assignment.course_id}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1 ring-1 ring-inset ring-slate-200/80">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          {assignment.total_marks} marks
        </span>
      </div>

      <div className="relative mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
        <DeadlineChip dueDate={assignment.due_date} />
        <span className="text-xs font-medium text-ink-400">{formatDate(assignment.due_date)}</span>
      </div>
    </Link>
  );
}
