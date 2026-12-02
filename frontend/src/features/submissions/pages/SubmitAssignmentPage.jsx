import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { PageHeader } from '../../../components/ui/organisms/PageHeader';
import { FormField } from '../../../components/ui/molecules/FormField';
import { Input } from '../../../components/ui/atoms/Input';
import { Button } from '../../../components/ui/atoms/Button';
import { StatusBadge } from '../../../components/ui/molecules/StatusBadge';
import { DeadlineChip } from '../../../components/ui/molecules/DeadlineChip';
import { ErrorState } from '../../../components/ui/molecules/ErrorState';
import { EmptyState } from '../../../components/ui/molecules/EmptyState';
import { Skeleton } from '../../../components/ui/atoms/Skeleton';
import { useAssignment } from '../../assignments/hooks/useAssignments';
import { useStudentSubmissions } from '../hooks/useSubmissions';
import { useSubmissionActions } from '../hooks/useSubmissionActions';
import { useAuth } from '../../../hooks/useAuth';
import { submissionSchema } from '../schemas/submissionSchema';
import { formatDate } from '../../../utils/dateUtils';

export function SubmitAssignmentPage() {
  const { assignmentId } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const { data: assignment, loading, error, refetch } = useAssignment(assignmentId);
  const { data: submissions } = useStudentSubmissions(session?.user_id);
  const { busy, submit } = useSubmissionActions();

  const existing = (submissions || []).find((item) => item.assignment_id === assignmentId);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(submissionSchema),
    defaultValues: { file_url: '' },
  });

  const onSubmit = async (values) => {
    try {
      const created = await submit({
        studentId: session.user_id,
        assignmentId,
        fileUrl: values.file_url.trim(),
      });
      toast.success('Assignment submitted.');
      navigate(`/student/submissions/${created.submission_id}`, { replace: true });
    } catch (requestError) {
      if (requestError?.fieldErrors?.file_url) {
        setError('file_url', { message: requestError.fieldErrors.file_url });
      }
      toast.error(requestError?.message || 'Submission failed.');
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

  if (error) return <ErrorState error={error} title="Assignment could not be loaded" onRetry={refetch} />;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Submit work"
        title={assignment?.title || 'Submit assignment'}
        description="The API accepts a URL to your submitted work — file uploads are not available."
        breadcrumbs={[
          { label: 'Student', to: '/student' },
          { label: 'Assignments', to: '/student/assignments' },
          { label: assignment?.title || 'Assignment', to: `/student/assignments/${assignmentId}` },
          { label: 'Submit' },
        ]}
      />

      {existing ? (
        <div className="card">
          <EmptyState
            title="Already submitted"
            description="The backend allows one submission per student per assignment."
            action={
              <Link to={`/student/submissions/${existing.submission_id}`}>
                <Button>View my submission</Button>
              </Link>
            }
          />
        </div>
      ) : assignment?.status !== 'PUBLISHED' ? (
        <div className="card">
          <EmptyState
            title="Submissions are closed"
            description={`This assignment is ${String(assignment?.status || '').toLowerCase()}. The API only accepts submissions for PUBLISHED assignments.`}
            action={
              <Link to={`/student/assignments/${assignmentId}`}>
                <Button variant="secondary">Back to assignment</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="card p-6 sm:p-7">
          <div className="mb-6 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-inset ring-slate-100">
            <StatusBadge status={assignment.status} />
            <DeadlineChip dueDate={assignment.due_date} />
            <span className="text-xs text-ink-500">Due {formatDate(assignment.due_date)}</span>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <FormField
              id="file_url"
              label="Submission URL"
              error={errors.file_url?.message}
              hint="A GitHub repository, Google Drive link, or any accessible URL."
              required
            >
              <Input
                id="file_url"
                type="url"
                placeholder="https://github.com/your-name/your-repo"
                invalid={Boolean(errors.file_url)}
                {...register('file_url')}
              />
            </FormField>

            <div className="rounded-xl bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-800 ring-1 ring-inset ring-amber-100">
              Make sure the link is publicly accessible. When you submit, the API records your
              submission date and marks it late automatically if the due date has passed.
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-5">
              <Link to={`/student/assignments/${assignmentId}`}>
                <Button type="button" variant="secondary">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" isLoading={busy}>
                Submit assignment
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
