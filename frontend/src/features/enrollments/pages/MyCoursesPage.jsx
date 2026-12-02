import { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../../components/ui/organisms/PageHeader';
import { Button } from '../../../components/ui/atoms/Button';
import { Badge } from '../../../components/ui/atoms/Badge';
import { ErrorState } from '../../../components/ui/molecules/ErrorState';
import { EmptyState } from '../../../components/ui/molecules/EmptyState';
import { Skeleton } from '../../../components/ui/atoms/Skeleton';
import { useApiResource } from '../../../hooks/useApiResource';
import { useAuth } from '../../../hooks/useAuth';
import { courseService } from '../../courses/services/courseService';
import { enrollmentService } from '../../enrollments/services/enrollmentService';

export function MyCoursesPage() {
  const { session } = useAuth();
  const studentId = session?.user_id;
  const [busyId, setBusyId] = useState(null);

  const { data, loading, error, refetch } = useApiResource(
    async () => {
      const [courses, enrollments] = await Promise.all([
        courseService.list(),
        enrollmentService.listForStudent(studentId),
      ]);
      return { courses: courses || [], enrollments: enrollments || [] };
    },
    [studentId],
    { enabled: Boolean(studentId) },
  );

  const courses = data?.courses || [];
  const enrollments = data?.enrollments || [];

  const enrollmentByCourse = useMemo(
    () => new Map(enrollments.map((item) => [item.course_id, item])),
    [enrollments],
  );

  const handleEnroll = async (courseId) => {
    setBusyId(courseId);
    try {
      await enrollmentService.enroll({ studentId, courseId });
      toast.success('Enrolled in course.');
      refetch();
    } catch (requestError) {
      toast.error(requestError?.message || 'Could not enroll.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDrop = async (enrollmentId) => {
    setBusyId(enrollmentId);
    try {
      await enrollmentService.drop(enrollmentId);
      toast.success('Enrollment dropped.');
      refetch();
    } catch (requestError) {
      toast.error(requestError?.message || 'Could not drop the enrollment.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Student workspace"
        title="My courses"
        description="Enroll in a course to submit its assignments. You can only submit work for courses you are actively enrolled in."
        breadcrumbs={[{ label: 'Student', to: '/student' }, { label: 'Courses' }]}
      />

      {error ? (
        <ErrorState error={error} onRetry={refetch} title="Courses could not be loaded" />
      ) : loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-36 w-full rounded-2xl" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={BookOpen}
            title="No courses available"
            description="Your lecturers have not created any courses yet."
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => {
            const enrollment = enrollmentByCourse.get(course.course_id);
            const active = enrollment?.status === 'ACTIVE';
            return (
              <article key={course.course_id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                      {course.course_code} · {course.course_id}
                    </p>
                    <h2 className="mt-1 truncate font-display text-base font-semibold text-ink-900">
                      {course.course_name}
                    </h2>
                  </div>
                  {active ? (
                    <Badge tone="success" dot>
                      Enrolled
                    </Badge>
                  ) : course.is_active ? (
                    <Badge tone="neutral">Open</Badge>
                  ) : (
                    <Badge tone="danger">Inactive</Badge>
                  )}
                </div>

                <p className="mt-2 text-xs text-ink-500">{course.credit_hours} credit hours</p>

                <div className="mt-4 border-t border-slate-100 pt-4">
                  {active ? (
                    <Button
                      variant="secondary"
                      className="w-full"
                      isLoading={busyId === enrollment.enrollment_id}
                      onClick={() => handleDrop(enrollment.enrollment_id)}
                    >
                      Drop course
                    </Button>
                  ) : (
                    <Button
                      className="w-full"
                      leftIcon={<CheckCircle2 className="h-4 w-4" />}
                      disabled={!course.is_active}
                      isLoading={busyId === course.course_id}
                      onClick={() => handleEnroll(course.course_id)}
                    >
                      Enroll
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
