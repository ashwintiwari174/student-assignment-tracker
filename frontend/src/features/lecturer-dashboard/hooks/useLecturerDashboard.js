import { useCallback } from 'react';
import { assignmentService } from '../../assignments/services/assignmentService';
import { submissionService } from '../../submissions/services/submissionService';
import { studentService } from '../../students/services/studentService';
import { useApiResource } from '../../../hooks/useApiResource';

export function useLecturerDashboard(lecturerId) {
  const loader = useCallback(async () => {
    const assignments = (await assignmentService.listByLecturer(lecturerId)) || [];

    const submissionGroups = await Promise.allSettled(
      assignments.map((assignment) => submissionService.listByAssignment(assignment.assignment_id)),
    );

    const submissions = submissionGroups.flatMap((result, index) => {
      if (result.status !== 'fulfilled') return [];
      return (result.value || []).map((submission) => ({
        ...submission,
        assignmentTitle: assignments[index]?.title,
        assignmentTotalMarks: assignments[index]?.total_marks,
      }));
    });

    const [students, gradeResults] = await Promise.all([
      studentService.listStudents().catch(() => []),
      Promise.allSettled(
        submissions
          .filter((submission) => submission.status === 'GRADED')
          .map((submission) => submissionService.getGrade(submission.submission_id)),
      ),
    ]);

    const grades = gradeResults
      .map((result) => (result.status === 'fulfilled' ? result.value : null))
      .filter(Boolean);

    return { assignments, submissions, grades, students: students || [] };
  }, [lecturerId]);

  return useApiResource(loader, [lecturerId], { enabled: Boolean(lecturerId) });
}
