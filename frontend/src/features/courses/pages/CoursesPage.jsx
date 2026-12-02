import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { BookOpen, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../../components/ui/organisms/PageHeader';
import { FormField } from '../../../components/ui/molecules/FormField';
import { Input } from '../../../components/ui/atoms/Input';
import { Button } from '../../../components/ui/atoms/Button';
import { Badge } from '../../../components/ui/atoms/Badge';
import { ErrorState } from '../../../components/ui/molecules/ErrorState';
import { EmptyState } from '../../../components/ui/molecules/EmptyState';
import { Skeleton } from '../../../components/ui/atoms/Skeleton';
import { useApiResource } from '../../../hooks/useApiResource';
import { courseService } from '../services/courseService';

export function CoursesPage() {
  const { data, loading, error, refetch } = useApiResource(() => courseService.list());
  const [busy, setBusy] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: { course_id: '', course_name: '', course_code: '', credit_hours: 15 },
  });

  const courses = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const onSubmit = async (values) => {
    setBusy(true);
    try {
      await courseService.create({
        course_id: values.course_id.trim(),
        course_name: values.course_name.trim(),
        course_code: values.course_code.trim(),
        credit_hours: Number(values.credit_hours),
      });
      toast.success('Course created.');
      reset({ course_id: '', course_name: '', course_code: '', credit_hours: 15 });
      refetch();
    } catch (requestError) {
      toast.error(requestError?.message || 'Could not create the course.');
    } finally {
      setBusy(false);
    }
  };

  const deactivate = async (courseId) => {
    try {
      await courseService.deactivate(courseId);
      toast.success('Course deactivated.');
      refetch();
    } catch (requestError) {
      toast.error(requestError?.message || 'Could not deactivate the course.');
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Teaching workspace"
        title="Courses"
        description="Create the course catalogue students enroll in. Assignments belong to a course."
        breadcrumbs={[{ label: 'Lecturer', to: '/lecturer' }, { label: 'Courses' }]}
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
        <section className="card p-6">
          <h2 className="font-display text-base font-semibold text-ink-900">Add a course</h2>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4" noValidate>
            <FormField id="course_id" label="Course ID" error={errors.course_id?.message} required>
              <Input id="course_id" placeholder="e.g. c3" {...register('course_id', { required: 'Course ID is required' })} />
            </FormField>
            <FormField id="course_name" label="Course name" error={errors.course_name?.message} required>
              <Input id="course_name" placeholder="e.g. Operating Systems" {...register('course_name', { required: 'Course name is required' })} />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="course_code" label="Course code" error={errors.course_code?.message} required>
                <Input id="course_code" placeholder="e.g. CS303" {...register('course_code', { required: 'Course code is required' })} />
              </FormField>
              <FormField id="credit_hours" label="Credit hours" error={errors.credit_hours?.message} required>
                <Input id="credit_hours" type="number" min={1} {...register('credit_hours', { required: 'Credit hours are required' })} />
              </FormField>
            </div>
            <div className="flex justify-end border-t border-slate-100 pt-4">
              <Button type="submit" isLoading={busy} leftIcon={<Plus className="h-4 w-4" />}>
                Create course
              </Button>
            </div>
          </form>
        </section>

        <section className="card p-6">
          <h2 className="font-display text-base font-semibold text-ink-900">Catalogue</h2>
          {error ? (
            <ErrorState error={error} onRetry={refetch} title="Courses could not be loaded" />
          ) : loading ? (
            <div className="mt-4 space-y-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : courses.length === 0 ? (
            <EmptyState icon={BookOpen} title="No courses yet" description="Add your first course to start creating assignments." />
          ) : (
            <ul className="mt-4 space-y-2">
              {courses.map((course) => (
                <li key={course.course_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink-900">
                      {course.course_name} <span className="text-xs font-medium text-ink-400">({course.course_code})</span>
                    </p>
                    <p className="text-xs text-ink-500">
                      {course.course_id} · {course.credit_hours} credit hours
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={course.is_active ? 'success' : 'neutral'} dot>
                      {course.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                    {course.is_active ? (
                      <Button size="sm" variant="ghost" onClick={() => deactivate(course.course_id)}>
                        Deactivate
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
