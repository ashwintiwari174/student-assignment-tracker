import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, ExternalLink, FileText, GraduationCap } from 'lucide-react';
import { PageHeader } from '../../../components/ui/organisms/PageHeader';
import { Button } from '../../../components/ui/atoms/Button';
import { StatusBadge } from '../../../components/ui/molecules/StatusBadge';
import { ErrorState } from '../../../components/ui/molecules/ErrorState';
import { Skeleton } from '../../../components/ui/atoms/Skeleton';
import { DeadlineChip } from '../../../components/ui/molecules/DeadlineChip';
import { EmptyState } from '../../../components/ui/molecules/EmptyState';
import { useSubmission } from '../hooks/useSubmissions';
import { useAssignment } from '../../assignments/hooks/useAssignments';
import { useApiResource } from '../../../hooks/useApiResource';
import { gradingService } from '../../grading/services/gradingService';
import { formatDate, formatDateTime } from '../../../utils/dateUtils';import { formatPercentage, formatScore } from '../../../utils/formatters';

export function SubmissionDetailsPage() {
  const { submissionId } = useParams();
  const { data: submission, loading, error, refetch } = useSubmission(submissionId);
  const assignmentState = useAssignment(submission?.assignment_id);
  const assignment = assignmentState.data;
  const gradeState = useApiResource(
    () => gradingService.getGrade(submissionId),
    [submissionId, submission?.status],
    { enabled: Boolean(submission && submission.status === 'GRADED') },
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    );
  }

  if (error) return <ErrorState error={error} title="Submission could not be loaded" onRetry={refetch} />;
  if (!submission) return <EmptyState title="Submission not found" />;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow={`Submission ${submission.submission_id}`}
        title={assignment?.title || 'Submission details'}
        breadcrumbs={[
          { label: 'Student', to: '/student' },
          { label: 'Submissions', to: '/student/submissions' },
          { label: 'Details' },
        ]}
        actions={
          <Button variant="secondary" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={() => window.history.back()}>
            Back
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <section className="card p-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={submission.status} />
            <DeadlineChip dueDate={assignment?.due_date} />
          </div>

          <h2 className="mt-5 font-display text-base font-semibold text-ink-900">Submitted work</h2>
          <a
            href={submission.file_url}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-2 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-brand-700 transition hover:border-brand-200 hover:bg-brand-50/50"
          >
            <FileText className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-all font-medium">{submission.file_url}</span>
            <ExternalLink className="ml-auto mt-0.5 h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
          </a>

          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50/80 px-3.5 py-3 ring-1 ring-inset ring-slate-100">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Submitted</dt>
              <dd className="mt-0.5 text-sm font-medium text-ink-800">{formatDateTime(submission.submission_date)}</dd>
            </div>
            <div className="rounded-xl bg-slate-50/80 px-3.5 py-3 ring-1 ring-inset ring-slate-100">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Assignment</dt>
              <dd className="mt-0.5 truncate text-sm font-medium text-ink-800">
                {assignment ? (
                  <Link to={`/student/assignments/${assignment.assignment_id}`} className="text-brand-700 hover:underline">
                    {assignment.title}
                  </Link>
                ) : (
                  submission.assignment_id
                )}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50/80 px-3.5 py-3 ring-1 ring-inset ring-slate-100">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Course</dt>
              <dd className="mt-0.5 text-sm font-medium text-ink-800">{assignment?.course_id || '—'}</dd>
            </div>
            <div className="rounded-xl bg-slate-50/80 px-3.5 py-3 ring-1 ring-inset ring-slate-100">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Due date</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-ink-800">
                <CalendarDays className="h-3.5 w-3.5 text-ink-400" aria-hidden="true" />
                {formatDate(assignment?.due_date)}
              </dd>
            </div>
          </dl>
        </section>

        <aside className="space-y-5">
          <div className="glass-card p-5">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-brand-600" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-ink-900">Grade</h2>
            </div>

            {submission.status !== 'GRADED' ? (
              <p className="mt-3 text-sm text-ink-500">
                Not graded yet. Your lecturer will review this submission.
              </p>
            ) : gradeState.loading ? (
              <div className="mt-3 space-y-2">
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-4 w-full" />
              </div>
            ) : gradeState.error ? (
              <ErrorState error={gradeState.error} onRetry={gradeState.refetch} className="mt-3" />
            ) : gradeState.data ? (
              <div className="mt-3">
                <p className="font-display text-3xl font-bold text-ink-900">
                  {formatScore(gradeState.data.score, assignment?.total_marks)}
                </p>
                <p className="mt-1 inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-100">
                  {formatPercentage(gradeState.data.percentage)}
                </p>
                <div className="mt-4 rounded-xl bg-slate-50 p-3.5 ring-1 ring-inset ring-slate-100">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Feedback</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-600">
                    {gradeState.data.feedback || 'No feedback provided.'}
                  </p>
                </div>
                <p className="mt-3 text-[11px] text-ink-400">Graded {formatDate(gradeState.data.graded_date)}</p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-ink-500">Grade details are unavailable.</p>
            )}
          </div>

          <div className="card p-5 text-xs leading-relaxed text-ink-500">
            The API stores one submission per assignment and grades are final — resubmission and
            re-grading are not supported.
          </div>
        </aside>
      </div>
    </div>
  );
}
