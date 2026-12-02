import { useCallback } from 'react';
import { assignmentService } from '../services/assignmentService';
import { useApiResource } from '../../../hooks/useApiResource';

export function useAssignments({ lecturerId, courseId } = {}) {
  return useApiResource(
    () => {
      if (lecturerId) return assignmentService.listByLecturer(lecturerId);
      if (courseId) return assignmentService.listByCourse(courseId);
      return assignmentService.list();
    },
    [lecturerId, courseId],
  );
}

export function useAssignment(assignmentId) {
  const loader = useCallback(() => assignmentService.get(assignmentId), [assignmentId]);
  return useApiResource(loader, [assignmentId], { enabled: Boolean(assignmentId) });
}
