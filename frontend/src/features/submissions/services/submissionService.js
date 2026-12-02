import { http } from '../../../services/api/http';
import { ENDPOINTS } from '../../../services/api/endpoints';

export const submissionService = {
  // The backend takes assignment_id as a query parameter, not in the body.
  async submit({ studentId, assignmentId, fileUrl }) {
    const { data } = await http.post(
      ENDPOINTS.submissions,
      { student_id: studentId, file_url: fileUrl },
      { params: { assignment_id: assignmentId } },
    );
    return data;
  },
  async listByStudent(studentId) {
    const { data } = await http.get(ENDPOINTS.submissionsByStudent(studentId));
    return data;
  },
  async listByAssignment(assignmentId) {
    const { data } = await http.get(ENDPOINTS.submissionsByAssignment(assignmentId));
    return data;
  },
  async get(submissionId) {
    const { data } = await http.get(ENDPOINTS.submission(submissionId));
    return data;
  },
  // Returns null when the submission has not been graded (HTTP 200 with null).
  async getGrade(submissionId) {
    const { data } = await http.get(ENDPOINTS.gradeSubmission(submissionId));
    return data ?? null;
  },
};
