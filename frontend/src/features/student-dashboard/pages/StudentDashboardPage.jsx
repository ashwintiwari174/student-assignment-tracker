import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  ClipboardList,
  FileCheck2,
  Info,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageHeader } from '../../../components/ui/organisms/PageHeader';
import { StatCard } from '../../../components/ui/molecules/StatCard';
import { ErrorState } from '../../../components/ui/molecules/ErrorState';
import { EmptyState } from '../../../components/ui/molecules/EmptyState';
import { Skeleton } from '../../../components/ui/atoms/Skeleton';
import { StatusBadge } from '../../../components/ui/molecules/StatusBadge';
import { DeadlineChip } from '../../../components/ui/molecules/DeadlineChip';
import { Button } from '../../../components/ui/atoms/Button';
import { Badge } from '../../../components/ui/atoms/Badge';
import { useStudentDashboard } from '../hooks/useStudentDashboard';
import { useAuth } from '../../../hooks/useAuth';
import { daysUntil, formatDate, formatDateTime, isOverdue } from '../../../utils/dateUtils';
import { formatPercentage, truncate } from '../../../utils/formatters';

export function StudentDashboardPage() {
  const { session } = useAuth();
  const { data, loading, error, refetch } = useStudentDashboard(session?.user_id);

  const metrics = useMemo(() => {
    const assignments = data?.assignments || [];
    const submissions = data?.submissions || [];
    const grades = data?.grades || [];

    const published = assignments.filter((item) => item.status === 'PUBLISHED');
    const submittedIds = new Set(submissions.map((item) => item.assignment_id));
    const pending = published.filter((item) => !submittedIds.has(item.assignment_id));
    const assignmentMap = new Map(assignments.map((item) => [item.assignment_id, item]));

    const upcoming = [...pending]
      .filter((item) => daysUntil(item.due_date) !== null)
      .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)))
      .slice(0, 5);

    const recent = [...submissions]
      .sort((a, b) => String(b.submission_date).localeCompare(String(a.submission_date)))
      .slice(0, 5)
      .map((submission) => ({
        ...submission,
        assignment: assignmentMap.get(submission.assignment_id),
      }));

    const gradedRows = grades
      .map((grade) => ({
        ...grade,
        assignment: assignmentMap.get(grade.submission?.assignment_id),
      }))
      .filter((grade) => grade.assignment);

    const percentages = gradedRows
      .map((grade) => Number(grade.percentage))
      .filter((value) => Number.isFinite(value));
    const average = percentages.length
      ? percentages.reduce((sum, value) => sum + value, 0) / percentages.length
      : null;

    const chartData = gradedRows.slice(0, 6).map((grade) => ({
      name: truncate(grade.assignment.title, 18),
      percentage: Math.round(Number(grade.percentage) || 0),
    }));

    const overdue = published.filter(
      (item) => !submittedIds.has(item.assignment_id) && isOverdue(item.due_date),
    );

    return {
      published,
      submissions,
      pending,
      upcoming,
      recent,
      gradedRows,
      average,
      chartData,
      overdue,
      gradedCount: submissions.filter((item) => item.status === 'GRADED').length,
    };
  }, [data]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = (session?.name || '').split(' ')[0] || 'there';

  if (error) {
    return <ErrorState error={error} title="Dashboard could not be loaded" onRetry={refetch} />;
  }

  return (
    <div>
      <PageHeader
        eyebrow="Student dashboard"
        title={`${greeting}, ${firstName}`}
        description="Here is what needs your attention across your published assignments."
        breadcrumbs={[{ label: 'Student', to: '/student' }, { label: 'Dashboard' }]}
        actions={
          <Link to="/student/assignments">
            <Button leftIcon={<BookOpenCheck className="h-4 w-4" />}>Browse assignments</Button>
          </Link>
        }
      />

      <div className="mb-5 flex items-start gap-2 rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-xs leading-relaxed text-brand-900">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          This dashboard only shows published assignments for courses where you have an active
          enrollment. Manage your enrollments from <Link to="/student/courses" className="font-semibold underline">My courses</Link>.
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Published" value={loading ? '…' : metrics.published.length} hint="Assignments visible to you" icon={BookOpenCheck} tone="brand" />
        <StatCard label="Pending" value={loading ? '…' : metrics.pending.length} hint="Not submitted yet" icon={CalendarClock} tone="warning" />
        <StatCard label="Submitted" value={loading ? '…' : metrics.submissions.length} hint="Total submissions made" icon={ClipboardList} tone="info" />
        <StatCard
          label="Average grade"
          value={loading ? '…' : formatPercentage(metrics.average)}
          hint={`${metrics.gradedCount} graded submission${metrics.gradedCount === 1 ? '' : 's'}`}
          icon={TrendingUp}
          tone="success"
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-ink-900">Upcoming deadlines</h2>
              <p className="text-xs text-ink-500">Published assignments you have not submitted.</p>
            </div>
            <Link to="/student/assignments" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 space-y-2.5">
            {loading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="rounded-xl border border-slate-100 p-3.5">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="mt-2 h-3 w-1/3" />
                </div>
              ))
            ) : metrics.upcoming.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title="You are all caught up"
                description="No pending deadlines right now. Nicely done."
                className="py-8"
              />
            ) : (
              metrics.upcoming.map((assignment) => (
                <Link
                  key={assignment.assignment_id}
                  to={`/student/assignments/${assignment.assignment_id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white px-3.5 py-3 transition hover:border-brand-200 hover:bg-brand-50/30"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink-900">{assignment.title}</p>
                    <p className="mt-0.5 text-xs text-ink-500">
                      {assignment.course_id} · {assignment.total_marks} marks · {formatDate(assignment.due_date)}
                    </p>
                  </div>
                  <DeadlineChip dueDate={assignment.due_date} />
                </Link>
              ))
            )}
          </div>

          {metrics.overdue.length ? (
            <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50/60 px-3.5 py-2.5 text-xs text-rose-700">
              {metrics.overdue.length} assignment{metrics.overdue.length === 1 ? ' is' : 's are'} past due and not submitted.
            </div>
          ) : null}
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-ink-900">Grade overview</h2>
          <p className="text-xs text-ink-500">Percentage per graded assignment.</p>

          <div className="mt-4 h-56">
            {loading ? (
              <Skeleton className="h-full w-full rounded-xl" />
            ) : metrics.chartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.chartData} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} interval={0} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(99,102,241,0.06)' }}
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                    formatter={(value) => [`${value}%`, 'Percentage']}
                  />
                  <Bar dataKey="percentage" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                icon={TrendingUp}
                title="No grades yet"
                description="Graded work will be charted here."
                className="py-8"
              />
            )}
          </div>

          {metrics.average !== null ? (
            <div className="mt-2 flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 ring-1 ring-inset ring-slate-100">
              <span className="text-xs font-medium text-ink-500">Weighted class average</span>
              <Badge tone="success">{formatPercentage(metrics.average)}</Badge>
            </div>
          ) : null}
        </section>
      </div>

      <section className="card mt-5 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-ink-900">Recent submissions</h2>
            <p className="text-xs text-ink-500">Your latest work, newest first.</p>
          </div>
          <Link to="/student/submissions" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
            All submissions <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 space-y-2">
          {loading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="rounded-xl border border-slate-100 p-3.5">
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))
          ) : metrics.recent.length === 0 ? (
            <EmptyState icon={FileCheck2} title="No submissions yet" description="Submitted work will show up here." className="py-8" />
          ) : (
            metrics.recent.map((submission) => (
              <Link
                key={submission.submission_id}
                to={`/student/submissions/${submission.submission_id}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 px-3.5 py-3 transition hover:border-brand-200 hover:bg-brand-50/30"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink-900">
                    {submission.assignment?.title || submission.assignment_id}
                  </p>
                  <p className="text-xs text-ink-500">
                    {formatDateTime(submission.submission_date)}
                    {submission.assignment ? ` · ${submission.assignment.course_id}` : ''}
                  </p>
                </div>
                <StatusBadge status={submission.status} />
              </Link>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
