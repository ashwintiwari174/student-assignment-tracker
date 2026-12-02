import { Link, useNavigate } from 'react-router-dom';
import { Award, BookOpenCheck, Clock3, TrendingUp } from 'lucide-react';
import { PageHeader } from '../../../components/ui/organisms/PageHeader';
import { StatCard } from '../../../components/ui/molecules/StatCard';
import { DataTable } from '../../../components/ui/organisms/DataTable';
import { ErrorState } from '../../../components/ui/molecules/ErrorState';
import { EmptyState } from '../../../components/ui/molecules/EmptyState';
import { Button } from '../../../components/ui/atoms/Button';
import { Badge } from '../../../components/ui/atoms/Badge';
import { useStudentGrades } from '../hooks/useStudentGrades';
import { useAuth } from '../../../hooks/useAuth';
import { formatDateTime } from '../../../utils/dateUtils';
import { formatPercentage, formatScore } from '../../../utils/formatters';

export function MyGradesPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, refetch } = useStudentGrades(session?.user_id);

  const rows = data?.rows || [];
  const average = data?.average;
  const pending = data?.pending || 0;

  const columns = [
    {
      key: 'assignment',
      header: 'Assignment',
      render: (row) => (
        <div>
          <Link
            to={`/student/submissions/${row.submission_id}`}
            className="font-semibold text-ink-900 hover:text-brand-700"
          >
            {row.assignment?.title || row.submission?.assignment_id}
          </Link>
          <p className="mt-0.5 text-xs text-ink-500">{row.assignment?.course_id || '—'}</p>
        </div>
      ),
    },
    {
      key: 'score',
      header: 'Score',
      render: (row) => (
        <span className="font-semibold tabular-nums text-ink-900">
          {formatScore(row.score, row.assignment?.total_marks)}
        </span>
      ),
    },
    {
      key: 'percentage',
      header: 'Percentage',
      render: (row) => (
        <div className="flex min-w-[120px] items-center gap-2">
          <span className="w-12 text-xs font-semibold text-ink-700">{formatPercentage(row.percentage)}</span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
            <span
              className="block h-full rounded-full bg-brand-gradient"
              style={{ width: `${Math.min(100, Math.max(0, Number(row.percentage) || 0))}%` }}
            />
          </span>
        </div>
      ),
    },
    {
      key: 'feedback',
      header: 'Feedback',
      render: (row) => (
        <span className="block max-w-[240px] truncate text-xs text-ink-500" title={row.feedback}>
          {row.feedback || '—'}
        </span>
      ),
    },
    { key: 'graded_date', header: 'Graded', render: (row) => formatDateTime(row.graded_date) },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Student workspace"
        title="My grades"
        description="Grades are retrieved per submission; the API has no bulk grades endpoint."
        breadcrumbs={[{ label: 'Student', to: '/student' }, { label: 'Grades' }]}
        actions={<Button variant="secondary" onClick={refetch}>Refresh</Button>}
      />

      {error ? (
        <ErrorState error={error} title="Grades could not be loaded" onRetry={refetch} />
      ) : (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Average"
              value={loading ? '…' : formatPercentage(average)}
              hint="Across graded assignments"
              icon={TrendingUp}
              tone="success"
            />
            <StatCard label="Graded" value={loading ? '…' : rows.length} hint="Assignments with a final grade" icon={Award} tone="brand" />
            <StatCard label="Awaiting grade" value={loading ? '…' : pending} hint="Submitted, not graded yet" icon={Clock3} tone="warning" />
          </div>

          {rows.length === 0 && !loading ? (
            <div className="card">
              <EmptyState
                icon={BookOpenCheck}
                title="No grades yet"
                description="Once your lecturer grades a submission, the result will appear here."
                action={
                  <Link to="/student/assignments">
                    <Button>Browse assignments</Button>
                  </Link>
                }
              />
            </div>
          ) : (
            <DataTable
              columns={columns}
              rows={rows}
              loading={loading}
              onRowClick={(row) => navigate(`/student/submissions/${row.submission_id}`)}
            />
          )}

          <p className="mt-4 text-xs text-ink-400">
            A submission is graded once. The percentage is calculated by the API from the
            assignment's total marks.
          </p>
        </>
      )}
    </div>
  );
}
