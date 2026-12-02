import { http } from '../../../services/api/http';
import { ENDPOINTS } from '../../../services/api/endpoints';

export const enrollmentService = {
  async listForStudent(studentId) {
    const { data } = await http.get(ENDPOINTS.enrollmentsByStudent(studentId));
    return data;
  },
  async listForCourse(courseId) {
    const { data } = await http.get(ENDPOINTS.enrollmentsByCourse(courseId));
    return data;
  },
  async enroll({ studentId, courseId }) {
    const { data } = await http.post(ENDPOINTS.enrollments, {
      student_id: studentId,
      course_id: courseId,
    });
    return data;
  },
  async drop(enrollmentId) {
    const { data } = await http.post(ENDPOINTS.dropEnrollment(enrollmentId));
    return data;
  },
};
