import { useCallback } from 'react';
import { assignmentService } from '../../assignments/services/assignmentService';
import { submissionService } from '../../submissions/services/submissionService';
import { useApiResource } from '../../../hooks/useApiResource';

export function useStudentGrades(studentId) {
  const loader = useCallback(async () => {
    const [assignments, submissions] = await Promise.all([
      assignmentService.list(),
      submissionService.listByStudent(studentId),
    ]);

    const graded = (submissions || []).filter((item) => item.status === 'GRADED');
    const gradeResults = await Promise.allSettled(
      graded.map((item) => submissionService.getGrade(item.submission_id)),
    );

    const assignmentMap = new Map((assignments || []).map((item) => [item.assignment_id, item]));

    const rows = gradeResults
      .map((result, index) =>
        result.status === 'fulfilled' && result.value
          ? {
              ...result.value,
              id: result.value.grade_id,
              submission: graded[index],
              assignment: assignmentMap.get(graded[index].assignment_id),
            }
          : null,
      )
      .filter(Boolean);

    const percentages = rows
      .map((row) => Number(row.percentage))
      .filter((value) => Number.isFinite(value));

    return {
      assignments: assignments || [],
      submissions: submissions || [],
      rows,
      average: percentages.length
        ? percentages.reduce((sum, value) => sum + value, 0) / percentages.length
        : null,
      pending: (submissions || []).filter((item) => item.status !== 'GRADED').length,
    };
  }, [studentId]);

  return useApiResource(loader, [studentId], { enabled: Boolean(studentId) });
}
