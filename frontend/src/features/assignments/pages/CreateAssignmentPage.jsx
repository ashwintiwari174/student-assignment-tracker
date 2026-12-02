import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { PageHeader } from '../../../components/ui/organisms/PageHeader';
import { AssignmentForm } from '../components/AssignmentForm';
import { useAssignmentActions } from '../hooks/useAssignmentActions';
import { useApiResource } from '../../../hooks/useApiResource';
import { useAuth } from '../../../hooks/useAuth';
import { courseService } from '../../courses/services/courseService';

export function CreateAssignmentPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const { busy, create } = useAssignmentActions();
  const [serverFieldErrors, setServerFieldErrors] = useState({});
  const { data: courses, loading: coursesLoading } = useApiResource(
    () => courseService.list({ activeOnly: true }),
  );

  const handleSubmit = async (values) => {
    setServerFieldErrors({});
    try {
      const created = await create({
        lecturer_id: session.user_id,
        course_id: values.course_id.trim(),
        title: values.title.trim(),
        description: values.description.trim(),
        due_date: values.due_date,
        total_marks: Number(values.total_marks),
      });
      toast.success('Draft assignment created.');
      navigate(`/lecturer/assignments/${created.assignment_id}`, { replace: true });
    } catch (error) {
      if (error?.fieldErrors) setServerFieldErrors(error.fieldErrors);
      toast.error(error?.message || 'Could not create the assignment.');
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Lecturer workspace"
        title="Create assignment"
        description="Drafts stay hidden from students until you publish them. The course must already exist on the backend."
        breadcrumbs={[
          { label: 'Lecturer', to: '/lecturer' },
          { label: 'Assignments', to: '/lecturer/assignments' },
          { label: 'Create' },
        ]}
      />
      <div className="card p-6 sm:p-7">
        <AssignmentForm
          mode="create"
          courses={coursesLoading ? [] : courses || []}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/lecturer/assignments')}
          isSubmitting={busy}
          serverFieldErrors={serverFieldErrors}
        />
      </div>
    </div>
  );
}
