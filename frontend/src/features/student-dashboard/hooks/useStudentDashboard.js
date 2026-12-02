import { useCallback } from 'react';
import { assignmentService } from '../../assignments/services/assignmentService';
import { submissionService } from '../../submissions/services/submissionService';
import { enrollmentService } from '../../enrollments/services/enrollmentService';
import { useApiResource } from '../../../hooks/useApiResource';

async function loadGrades(submissions) {
  const graded = submissions.filter((item) => item.status === 'GRADED');
  const results = await Promise.allSettled(
    graded.map((item) => submissionService.getGrade(item.submission_id)),
  );
  return results
    .map((result, index) => (result.status === 'fulfilled' ? result.value : null))
    .filter(Boolean)
    .map((grade) => ({
      ...grade,
      submission: graded.find((item) => item.submission_id === grade.submission_id),
    }));
}

export function useStudentDashboard(studentId) {
  const loader = useCallback(async () => {
    const [allAssignments, submissions, enrollments] = await Promise.all([
      assignmentService.list(),
      submissionService.listByStudent(studentId),
      enrollmentService.listForStudent(studentId),
    ]);
    const enrolledCourseIds = new Set(
      (enrollments || [])
        .filter((item) => item.status === 'ACTIVE')
        .map((item) => item.course_id),
    );
    const assignments = (allAssignments || []).filter((item) =>
      enrolledCourseIds.has(item.course_id),
    );
    const grades = await loadGrades(submissions || []);
    return { assignments, submissions: submissions || [], grades, enrollments: enrollments || [] };
  }, [studentId]);

  return useApiResource(loader, [studentId], { enabled: Boolean(studentId) });
}
