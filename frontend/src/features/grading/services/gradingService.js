import { http } from '../../../services/api/http';
import { ENDPOINTS } from '../../../services/api/endpoints';

export const gradingService = {
  async grade(submissionId, { lecturerId, score, feedback }) {
    const { data } = await http.post(ENDPOINTS.gradeSubmission(submissionId), {
      lecturer_id: lecturerId,
      score,
      feedback,
    });
    return data;
  },
  async getGrade(submissionId) {
    const { data } = await http.get(ENDPOINTS.gradeSubmission(submissionId));
    return data ?? null;
  },
};
