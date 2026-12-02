import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  FileCheck2,
  Layers,
  Pencil,
  Send,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../../components/ui/organisms/PageHeader';
import { Button } from '../../../components/ui/atoms/Button';
import { Badge } from '../../../components/ui/atoms/Badge';
import { StatusBadge } from '../../../components/ui/molecules/StatusBadge';
import { DeadlineChip } from '../../../components/ui/molecules/DeadlineChip';
import { ErrorState } from '../../../components/ui/molecules/ErrorState';
import { ConfirmDialog } from '../../../components/ui/molecules/ConfirmDialog';
import { Skeleton } from '../../../components/ui/atoms/Skeleton';
import { EmptyState } from '../../../components/ui/molecules/EmptyState';
import { useAssignment } from '../hooks/useAssignments';
import { useAssignmentActions } from '../hooks/useAssignmentActions';
import { useAssignmentSubmissions, useStudentSubmissions } from '../../submissions/hooks/useSubmissions';
import { useApiResource } from '../../../hooks/useApiResource';
import { gradingService } from '../../grading/services/gradingService';
import { useAuth } from '../../../hooks/useAuth';
import { formatDate, formatDateTime, isOverdue } from '../../../utils/dateUtils';
import { formatPercentage, formatScore } from '../../../utils/formatters';

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-slate-50/80 px-3.5 py-3 ring-1 ring-inset ring-slate-100">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">{label}</p>
        <p className="mt-0.5 truncate text-sm font-medium text-ink-800">{value}</p>
      </div>
    </div>
  );
}

export function AssignmentDetailsPage({ mode = 'student' }) {
  const { assignmentId } = useParams();
  const { session } = useAuth();
  const navigate = useNavigate();
  const isLecturer = mode === 'lecturer';
  const { data: assignment, loading, error, refetch } = useAssignment(assignmentId);
  const studentSubmissions = useStudentSubmissions(isLecturer ? null : session?.user_id);
  const assignmentSubmissions = useAssignmentSubmissions(isLecturer ? assignmentId : null);
  const { busy, publish, close, remove } = useAssignmentActions();
  const [confirmAction, setConfirmAction] = useState(null);

  const submission = (studentSubmissions.data || []).find(
    (item) => item.assignment_id === assignmentId,
  );

  const gradeState = useApiResource(
    () => gradingService.getGrade(submission.submission_id),
    [submission?.submission_id, submission?.status],
    { enabled: Boolean(submission && submission.status === 'GRADED') },
  );

  const submissions = assignmentSubmissions.data || [];
  const gradedCount = submissions.filter((item) => item.status === 'GRADED').length;
  const basePath = isLecturer ? '/lecturer' : '/student';

  const handleAction = async () => {
    try {
      if (confirmAction === 'publish') {
        await publish(assignmentId, session.user_id);
        toast.success('Assignment published.');
      } else if (confirmAction === 'close') {
        await close(assignmentId, session.user_id);
        toast.success('Assignment closed.');
      } else if (confirmAction === 'delete') {
        await remove(assignmentId, session.user_id);
        toast.success('Draft assignment deleted.');
        navigate('/lecturer/assignments');
        return;
      }
      setConfirmAction(null);
      refetch();
      assignmentSubmissions.refetch();
    } catch (requestError) {
      toast.error(requestError?.message || 'Action failed.');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (error) {
    return (
      <ErrorState
        error={error}
        title="Assignment could not be loaded"
        onRetry={refetch}
      />
    );
  }

  if (!assignment) {
    return <EmptyState title="Assignment not found" description="It may have been deleted." />;
  }

  const overdue = isOverdue(assignment.due_date) && !submission;

  return (
    <div>
      <PageHeader
        eyebrow={`${assignment.course_id} · ${assignment.total_marks} marks`}
        title={assignment.title}
        breadcrumbs={[
          { label: isLecturer ? 'Lecturer' : 'Student', to: basePath },
          { label: 'Assignments', to: `${basePath}/assignments` },
          { label: assignment.title },
        ]}
        actions={
          <>
            <Button variant="secondary" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate(-1)}>
              Back
            </Button>
            {isLecturer ? (
              <>
                {assignment.status !== 'CLOSED' ? (
                  <Button
                    variant="secondary"
                    leftIcon={<Pencil className="h-4 w-4" />}
                    onClick={() => navigate(`/lecturer/assignments/${assignmentId}/edit`)}
                  >
                    Edit
                  </Button>
                ) : null}
                <Button
                  variant="secondary"
                  leftIcon={<Users className="h-4 w-4" />}
                  onClick={() => navigate(`/lecturer/assignments/${assignmentId}/submissions`)}
                >
                  Submissions
                </Button>
                {assignment.status === 'DRAFT' ? (
                  <Button leftIcon={<Send className="h-4 w-4" />} onClick={() => setConfirmAction('publish')}>
                    Publish
                  </Button>
                ) : null}
                {assignment.status === 'PUBLISHED' ? (
                  <Button variant="danger" leftIcon={<XCircle className="h-4 w-4" />} onClick={() => setConfirmAction('close')}>
                    Close
                  </Button>
                ) : null}
                {assignment.status === 'DRAFT' ? (
                  <Button
                    variant="ghost"
                    className="text-rose-600 hover:bg-rose-50"
                    leftIcon={<Trash2 className="h-4 w-4" />}
                    onClick={() => setConfirmAction('delete')}
                  >
                    Delete
                  </Button>
                ) : null}
              </>
            ) : assignment.status === 'PUBLISHED' && !submission ? (
              <Button
                leftIcon={<Send className="h-4 w-4" />}
                onClick={() => navigate(`/student/assignments/${assignmentId}/submit`)}
              >
                Submit work
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <section className="card p-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={assignment.status} />
            <DeadlineChip dueDate={assignment.due_date} />
            {submission ? <Badge tone="success" dot>Submitted</Badge> : null}
            {overdue ? <Badge tone="danger" dot>Past due</Badge> : null}
          </div>

          <h2 className="mt-5 font-display text-lg font-semibold text-ink-900">Description</h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-600">
            {assignment.description || 'No description was provided.'}
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <DetailItem icon={Layers} label="Course" value={assignment.course_id} />
            <DetailItem icon={CalendarDays} label="Due date" value={formatDate(assignment.due_date)} />
            <DetailItem icon={FileCheck2} label="Total marks" value={`${assignment.total_marks} marks`} />
            <DetailItem
              icon={CheckCircle2}
              label="Assignment ID"
              value={assignment.assignment_id}
            />
          </div>

          {!isLecturer ? (
            <div className="mt-6 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
              <h3 className="text-sm font-semibold text-ink-800">Submission</h3>
              {submission ? (
                <div className="mt-2 space-y-2 text-sm text-ink-600">
                  <p>
                    Submitted on <span className="font-medium text-ink-800">{formatDateTime(submission.submission_date)}</span>
                  </p>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={submission.status} />
                    <Link to={`/student/submissions/${submission.submission_id}`} className="text-xs font-semibold text-brand-700 hover:underline">
                      View submission
                    </Link>
                  </div>
                  {submission.status === 'GRADED' ? (
                    gradeState.data ? (
                      <div className="mt-3 rounded-lg bg-white p-3 ring-1 ring-inset ring-slate-200">
                        <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Grade</p>
                        <p className="mt-1 font-display text-xl font-bold text-ink-900">
                          {formatScore(gradeState.data.score, assignment.total_marks)}{' '}
                          <span className="text-sm font-semibold text-emerald-600">
                            {formatPercentage(gradeState.data.percentage)}
                          </span>
                        </p>
                        <p className="mt-1 text-xs text-ink-500">{gradeState.data.feedback || 'No feedback provided.'}</p>
                      </div>
                    ) : null
                  ) : null}
                </div>
              ) : assignment.status !== 'PUBLISHED' ? (
                <p className="mt-1 text-sm text-ink-500">
                  This assignment is not open for submissions ({assignment.status.toLowerCase()}).
                </p>
              ) : (
                <p className="mt-1 text-sm text-ink-500">
                  You have not submitted this assignment yet. The API accepts one submission per assignment.
                </p>
              )}
            </div>
          ) : null}
        </section>

        <aside className="space-y-5">
          <div className="glass-card p-5">
            <h3 className="font-display text-sm font-semibold text-ink-900">At a glance</h3>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-500">Status</dt>
                <dd><StatusBadge status={assignment.status} /></dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-500">Due</dt>
                <dd className="font-medium text-ink-800">{formatDate(assignment.due_date)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-500">Total marks</dt>
                <dd className="font-medium text-ink-800">{assignment.total_marks}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-500">Lecturer</dt>
                <dd className="truncate font-medium text-ink-800" title={assignment.lecturer_id}>
                  {assignment.lecturer_id}
                </dd>
              </div>
            </dl>
          </div>

          {isLecturer ? (
            <div className="card p-5">
              <h3 className="font-display text-sm font-semibold text-ink-900">Submissions</h3>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-inset ring-slate-100">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Total</p>
                  <p className="font-display text-2xl font-bold text-ink-900">{submissions.length}</p>
                </div>
                <div className="rounded-xl bg-emerald-50/70 p-3 ring-1 ring-inset ring-emerald-100">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Graded</p>
                  <p className="font-display text-2xl font-bold text-emerald-800">{gradedCount}</p>
                </div>
              </div>
              <Button
                variant="secondary"
                className="mt-4 w-full"
                onClick={() => navigate(`/lecturer/assignments/${assignmentId}/submissions`)}
              >
                Review submissions
              </Button>
            </div>
          ) : null}
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleAction}
        isLoading={busy}
        title={
          confirmAction === 'publish'
            ? 'Publish this assignment?'
            : confirmAction === 'close'
              ? 'Close this assignment?'
              : 'Delete this draft?'
        }
        description={
          confirmAction === 'close'
            ? 'No further submissions will be accepted.'
            : confirmAction === 'delete'
              ? 'The draft will be permanently removed.'
              : 'Students will be able to submit work immediately.'
        }
        confirmLabel={
          confirmAction === 'publish' ? 'Publish' : confirmAction === 'close' ? 'Close assignment' : 'Delete draft'
        }
        variant={confirmAction === 'publish' ? 'primary' : 'danger'}
      />
    </div>
  );
}
