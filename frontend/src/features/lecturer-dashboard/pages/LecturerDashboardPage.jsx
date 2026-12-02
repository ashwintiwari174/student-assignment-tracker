import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenCheck,
  Clock3,
  FilePlus2,
  GraduationCap,
  Layers,
  Users,
} from 'lucide-react';
import { PageHeader } from '../../../components/ui/organisms/PageHeader';
import { StatCard } from '../../../components/ui/molecules/StatCard';
import { ErrorState } from '../../../components/ui/molecules/ErrorState';
import { EmptyState } from '../../../components/ui/molecules/EmptyState';
import { Skeleton } from '../../../components/ui/atoms/Skeleton';
import { StatusBadge } from '../../../components/ui/molecules/StatusBadge';
import { DeadlineChip } from '../../../components/ui/molecules/DeadlineChip';
import { Button } from '../../../components/ui/atoms/Button';
import { useLecturerDashboard } from '../hooks/useLecturerDashboard';
import { useAuth } from '../../../hooks/useAuth';
import { formatDateTime, relativeTime } from '../../../utils/dateUtils';
import { formatPercentage } from '../../../utils/formatters';

const statusMeta = [
  { key: 'DRAFT', label: 'Draft', bar: 'bg-slate-400', text: 'text-ink-600' },
  { key: 'PUBLISHED', label: 'Published', bar: 'bg-emerald-500', text: 'text-emerald-700' },
  { key: 'CLOSED', label: 'Closed', bar: 'bg-violet-400', text: 'text-violet-700' },
];

export function LecturerDashboardPage() {
  const { session } = useAuth();
  const { data, loading, error, refetch } = useLecturerDashboard(session?.user_id);

  const metrics = useMemo(() => {
    const assignments = data?.assignments || [];
    const submissions = data?.submissions || [];
    const grades = data?.grades || [];
    const students = data?.students || [];

    const studentMap = new Map(students.map((student) => [student.user_id, student]));
    const counts = statusMeta.reduce((accumulator, item) => {
      accumulator[item.key] = assignments.filter((assignment) => assignment.status === item.key).length;
      return accumulator;
    }, {});

    const pending = submissions.filter((submission) => submission.status !== 'GRADED');
    const recent = [...submissions]
      .sort((a, b) => String(b.submission_date).localeCompare(String(a.submission_date)))
      .slice(0, 6)
      .map((submission) => ({
        ...submission,
        student: studentMap.get(submission.student_id),
      }));

    const percentages = grades
      .map((grade) => Number(grade.percentage))
      .filter((value) => Number.isFinite(value));
    const average = percentages.length
      ? percentages.reduce((sum, value) => sum + value, 0) / percentages.length
      : null;

    const nearest = [...assignments]
      .filter((assignment) => assignment.status !== 'CLOSED')
      .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)))
      .slice(0, 4);

    return {
      assignments,
      submissions,
      pending,
      recent,
      counts,
      average,
      nearest,
      gradedCount: submissions.length - pending.length,
      totalStudents: new Set(submissions.map((submission) => submission.student_id)).size,
    };
  }, [data]);

  if (error) {
    return <ErrorState error={error} title="Dashboard could not be loaded" onRetry={refetch} />;
  }

  const totalAssignments = metrics.assignments.length || 1;

  return (
    <div>
      <PageHeader
        eyebrow="Lecturer dashboard"
        title={`Welcome back, ${session?.name || 'lecturer'}`}
        description="A live view of your assignment pipeline, submissions, and grading backlog."
        breadcrumbs={[{ label: 'Lecturer', to: '/lecturer' }, { label: 'Dashboard' }]}
        actions={
          <Link to="/lecturer/assignments/new">
            <Button leftIcon={<FilePlus2 className="h-4 w-4" />}>New assignment</Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Assignments" value={loading ? '…' : metrics.assignments.length} hint={`${metrics.counts.DRAFT || 0} drafts`} icon={BookOpenCheck} tone="brand" />
        <StatCard label="Published" value={loading ? '…' : metrics.counts.PUBLISHED || 0} hint={`${metrics.counts.CLOSED || 0} closed`} icon={Layers} tone="success" />
        <StatCard label="Submissions" value={loading ? '…' : metrics.submissions.length} hint={`${metrics.totalStudents} distinct students`} icon={Users} tone="info" />
        <StatCard label="Pending grading" value={loading ? '…' : metrics.pending.length} hint="Submissions awaiting feedback" icon={Clock3} tone="warning" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <section className="card p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-ink-900">Assignment pipeline</h2>
          <p className="text-xs text-ink-500">Distribution across the API lifecycle.</p>

          <div className="mt-5 space-y-4">
            {loading ? (
              Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-10 w-full rounded-xl" />)
            ) : (
              statusMeta.map((item) => {
                const count = metrics.counts[item.key] || 0;
                const width = Math.round((count / totalAssignments) * 100);
                return (
                  <div key={item.key}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-ink-600">{item.label}</span>
                      <span className={`font-semibold ${item.text}`}>{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${item.bar} transition-all`} style={{ width: `${width}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 p-3.5 ring-1 ring-inset ring-slate-100">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Graded</p>
              <p className="mt-1 font-display text-xl font-bold text-ink-900">{loading ? '…' : metrics.gradedCount}</p>
            </div>
            <div className="rounded-xl bg-emerald-50/70 p-3.5 ring-1 ring-inset ring-emerald-100">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Class average</p>
              <p className="mt-1 font-display text-xl font-bold text-emerald-800">
                {loading ? '…' : formatPercentage(metrics.average)}
              </p>
            </div>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-ink-900">Grading queue</h2>
              <p className="text-xs text-ink-500">Submissions that still need a grade.</p>
            </div>
            <Link to="/lecturer/assignments" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
              Assignments <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 space-y-2">
            {loading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="rounded-xl border border-slate-100 p-3.5">
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ))
            ) : metrics.pending.length === 0 ? (
              <EmptyState
                icon={GraduationCap}
                title="Nothing to grade"
                description="New submissions will land here for review."
                className="py-8"
              />
            ) : (
              metrics.pending.slice(0, 5).map((submission) => (
                <Link
                  key={submission.submission_id}
                  to={`/lecturer/submissions/${submission.submission_id}/grade`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 px-3.5 py-3 transition hover:border-brand-200 hover:bg-brand-50/30"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink-900">{submission.assignmentTitle}</p>
                    <p className="text-xs text-ink-500">
                      {submission.student_id} · {formatDateTime(submission.submission_date)}
                    </p>
                  </div>
                  <StatusBadge status={submission.status} />
                </Link>
              ))
            )}
          </div>
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-ink-900">Upcoming due dates</h2>
          <p className="text-xs text-ink-500">Your open assignments by deadline.</p>
          <div className="mt-4 space-y-2">
            {loading ? (
              <Skeleton className="h-24 w-full rounded-xl" />
            ) : metrics.nearest.length === 0 ? (
              <EmptyState title="No open assignments" description="Create a draft to get started." className="py-6" />
            ) : (
              metrics.nearest.map((assignment) => (
                <Link
                  key={assignment.assignment_id}
                  to={`/lecturer/assignments/${assignment.assignment_id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 px-3.5 py-3 transition hover:border-brand-200 hover:bg-brand-50/30"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink-900">{assignment.title}</p>
                    <p className="text-xs text-ink-500">{assignment.course_id}</p>
                  </div>
                  <DeadlineChip dueDate={assignment.due_date} />
                </Link>
              ))
            )}
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-ink-900">Recent activity</h2>
          <p className="text-xs text-ink-500">Latest submissions across your assignments.</p>
          <div className="mt-4 space-y-2">
            {loading ? (
              <Skeleton className="h-24 w-full rounded-xl" />
            ) : metrics.recent.length === 0 ? (
              <EmptyState title="No submissions yet" description="Student work will appear here." className="py-6" />
            ) : (
              metrics.recent.map((submission) => (
                <Link
                  key={submission.submission_id}
                  to={`/lecturer/submissions/${submission.submission_id}/grade`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 px-3.5 py-3 transition hover:border-brand-200 hover:bg-brand-50/30"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink-900">
                      {submission.student?.name || submission.student_id}
                    </p>
                    <p className="truncate text-xs text-ink-500">
                      {submission.assignmentTitle} · {relativeTime(submission.submission_date)}
                    </p>
                  </div>
                  <StatusBadge status={submission.status} />
                </Link>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
