import { useCallback, useState } from 'react';
import { assignmentService } from '../services/assignmentService';

export function useAssignmentActions() {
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
    create: (payload) => run(() => assignmentService.create(payload)),
    update: (assignmentId, payload) => run(() => assignmentService.update(assignmentId, payload)),
    publish: (assignmentId, lecturerId) => run(() => assignmentService.publish(assignmentId, lecturerId)),
    close: (assignmentId, lecturerId) => run(() => assignmentService.close(assignmentId, lecturerId)),
    remove: (assignmentId, lecturerId) => run(() => assignmentService.remove(assignmentId, lecturerId)),
  };
}
