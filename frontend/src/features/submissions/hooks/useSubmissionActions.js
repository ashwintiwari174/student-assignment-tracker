import { useCallback, useState } from 'react';
import { submissionService } from '../services/submissionService';
import { gradingService } from '../../grading/services/gradingService';

export function useSubmissionActions() {
  const [busy, setBusy] = useState(false);

  const run = useCallback(async (operation) => {
    setBusy(true);
    try {
      return await operation();
    } finally {
      setBusy(false);
    }
  }, []);

  return {
    busy,
    submit: (payload) => run(() => submissionService.submit(payload)),
    grade: (submissionId, payload) => run(() => gradingService.grade(submissionId, payload)),
  };
}
