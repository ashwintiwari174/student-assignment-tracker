import { useCallback } from 'react';
import { submissionService } from '../services/submissionService';
import { useApiResource } from '../../../hooks/useApiResource';

export function useStudentSubmissions(studentId) {
  const loader = useCallback(
    () => submissionService.listByStudent(studentId),
    [studentId],
  );
  return useApiResource(loader, [studentId], { enabled: Boolean(studentId) });
}

export function useSubmission(submissionId) {
  const loader = useCallback(() => submissionService.get(submissionId), [submissionId]);
  return useApiResource(loader, [submissionId], { enabled: Boolean(submissionId) });
}

export function useAssignmentSubmissions(assignmentId) {
  const loader = useCallback(
    () => submissionService.listByAssignment(assignmentId),
    [assignmentId],
  );
  return useApiResource(loader, [assignmentId], { enabled: Boolean(assignmentId) });
}
