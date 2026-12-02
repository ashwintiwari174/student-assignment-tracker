import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { PageHeader } from '../../../components/ui/organisms/PageHeader';
import { GradeForm } from '../components/GradeForm';
import { Button } from '../../../components/ui/atoms/Button';
import { StatusBadge } from '../../../components/ui/molecules/StatusBadge';
import { ErrorState } from '../../../components/ui/molecules/ErrorState';
import { Skeleton } from '../../../components/ui/atoms/Skeleton';
import { useSubmission } from '../../submissions/hooks/useSubmissions';
import { useAssignment } from '../../assignments/hooks/useAssignments';
import { useSubmissionActions } from '../../submissions/hooks/useSubmissionActions';
import { useApiResource } from '../../../hooks/useApiResource';
import { gradingService } from '../services/gradingService';
import { studentService } from '../../students/services/studentService';
import { useAuth } from '../../../hooks/useAuth';
import { formatDate, formatDateTime } from '../../../utils/dateUtils';
import { formatPercentage, formatScore } from '../../../utils/formatters';

export function GradeSubmissionPage() {
  const { submissionId } = useParams();
  const { session } = useAuth();
  const navigate = useNavigate();
  const { data: submission, loading, error, refetch } = useSubmission(submissionId);
  const assignmentState = useAssignment(submission?.assignment_id);
  const assignment = assignmentState.data;
  const gradeState = useApiResource(
    () => gradingService.getGrade(submissionId),
    [submissionId, submission?.status],
    { enabled: Boolean(submission) },
  );
  const studentState = useApiResource(
    () => studentService.getProfile(submission.student_id),
    [submission?.student_id],
    { enabled: Boolean(submission?.student_id) },
  );
  const { busy, grade } = useSubmissionActions();
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  const handleSubmit = async (values) => {
    setServerFieldErrors({});
    try {
      await grade(submissionId, {
        lecturerId: session.user_id,
        score: Number(values.score),
        feedback: values.feedback.trim(),
      });
      toast.success('Grade saved.');
      gradeState.refetch();
      refetch();
    } catch (requestError) {
      if (requestError?.fieldErrors) setServerFieldErrors(requestError.fieldErrors);
      toast.error(requestError?.message || 'Could not save the grade.');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (error) return <ErrorState error={error} title="Submission could not be loaded" onRetry={refetch} />;

  const existingGrade = gradeState.data;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Lecturer workspace"
        title="Grade submission"
        description={assignment?.title ? `${assignment.title} · ${assignment.course_id}` : 'Review and grade student work.'}
        breadcrumbs={[
          { label: 'Lecturer', to: '/lecturer' },
          { label: 'Assignments', to: '/lecturer/assignments' },
          {
            label: assignment?.title || 'Assignment',
            to: `/lecturer/assignments/${submission?.assignment_id}`,
          },
          { label: 'Grade' },
        ]}
        actions={
          <Button
            variant="secondary"
            onClick={() => navigate(`/lecturer/assignments/${submission.assignment_id}/submissions`)}
          >
            All submissions
          </Button>
        }
      />

      <div className="card mb-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Student</p>
            <p className="mt-0.5 font-display text-base font-semibold text-ink-900">
              {studentState.data?.name || submission.student_id}
            </p>
            <p className="text-xs text-ink-500">{submission.student_id}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={submission.status} />
            <span className="text-xs text-ink-500">{formatDateTime(submission.submission_date)}</span>
          </div>
        </div>
        <a
          href={submission.file_url}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-4 block break-all rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-brand-700 ring-1 ring-inset ring-slate-200/70 hover:underline"
        >
          {submission.file_url}
        </a>
      </div>

      {gradeState.loading ? (
        <div className="card space-y-3 p-6">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : gradeState.error ? (
        <ErrorState error={gradeState.error} onRetry={gradeState.refetch} />
      ) : existingGrade ? (
        <div className="card p-6">
          <h2 className="font-display text-lg font-semibold text-ink-900">Grade recorded</h2>
          <p className="mt-1 text-sm text-ink-500">This submission has already been graded and cannot be re-graded.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-100">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Score</p>
              <p className="mt-1 font-display text-2xl font-bold text-ink-900">
                {formatScore(existingGrade.score, assignment?.total_marks)}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/70 p-4 ring-1 ring-inset ring-emerald-100">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Percentage</p>
              <p className="mt-1 font-display text-2xl font-bold text-emerald-800">
                {formatPercentage(existingGrade.percentage)}
              </p>
            </div>
          </div>
          <div className="mt-4 rounded-xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-100">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Feedback</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-600">{existingGrade.feedback}</p>
          </div>
          <p className="mt-3 text-[11px] text-ink-400">Graded {formatDate(existingGrade.graded_date)}</p>
        </div>
      ) : (
        <div className="card p-6 sm:p-7">
          <GradeForm
            totalMarks={assignment?.total_marks || 100}
            onSubmit={handleSubmit}
            onCancel={() => navigate(`/lecturer/assignments/${submission.assignment_id}/submissions`)}
            isSubmitting={busy}
            serverFieldErrors={serverFieldErrors}
          />
        </div>
      )}
    </div>
  );
}
