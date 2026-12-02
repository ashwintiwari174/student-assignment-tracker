import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { PageHeader } from '../../../components/ui/organisms/PageHeader';
import { AssignmentForm } from '../components/AssignmentForm';
import { useAssignment } from '../hooks/useAssignments';
import { useAssignmentActions } from '../hooks/useAssignmentActions';
import { useAuth } from '../../../hooks/useAuth';
import { ErrorState } from '../../../components/ui/molecules/ErrorState';
import { Skeleton } from '../../../components/ui/atoms/Skeleton';

export function EditAssignmentPage() {
  const { assignmentId } = useParams();
  const { session } = useAuth();
  const navigate = useNavigate();
  const { data: assignment, loading, error, refetch } = useAssignment(assignmentId);
  const { busy, update } = useAssignmentActions();
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  const handleSubmit = async (values) => {
    setServerFieldErrors({});
    try {
      await update(assignmentId, {
        lecturer_id: session.user_id,
        title: values.title.trim(),
        due_date: values.due_date,
      });
      toast.success('Assignment updated.');
      navigate(`/lecturer/assignments/${assignmentId}`, { replace: true });
    } catch (requestError) {
      if (requestError?.fieldErrors) setServerFieldErrors(requestError.fieldErrors);
      toast.error(requestError?.message || 'Could not update the assignment.');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (error) return <ErrorState error={error} title="Assignment could not be loaded" onRetry={refetch} />;

  if (assignment?.status === 'CLOSED') {
    return (
      <div className="mx-auto max-w-3xl">
        <ErrorState
          error={new Error('Closed assignments cannot be edited by the API.')}
          title="Editing unavailable"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Lecturer workspace"
        title="Edit assignment"
        description={`Update "${assignment.title}" — only the title and due date are editable.`}
        breadcrumbs={[
          { label: 'Lecturer', to: '/lecturer' },
          { label: 'Assignments', to: '/lecturer/assignments' },
          { label: assignment.title, to: `/lecturer/assignments/${assignmentId}` },
          { label: 'Edit' },
        ]}
      />
      <div className="card p-6 sm:p-7">
        <AssignmentForm
          mode="edit"
          assignment={assignment}
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/lecturer/assignments/${assignmentId}`)}
          isSubmitting={busy}
          serverFieldErrors={serverFieldErrors}
        />
      </div>
    </div>
  );
}
