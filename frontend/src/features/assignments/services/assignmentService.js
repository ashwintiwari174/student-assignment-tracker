import { http } from '../../../services/api/http';
import { ENDPOINTS } from '../../../services/api/endpoints';

export const assignmentService = {
  async list() {
    const { data } = await http.get(ENDPOINTS.assignments);
    return data;
  },
  async listByLecturer(lecturerId) {
    const { data } = await http.get(ENDPOINTS.assignmentsByLecturer(lecturerId));
    return data;
  },
  async listByCourse(courseId) {
    const { data } = await http.get(ENDPOINTS.assignmentsByCourse(courseId));
    return data;
  },
  async listOverdue() {
    const { data } = await http.get(ENDPOINTS.overdueAssignments);
    return data;
  },
  async get(assignmentId) {
    const { data } = await http.get(ENDPOINTS.assignment(assignmentId));
    return data;
  },
  async create(payload) {
    const { data } = await http.post(ENDPOINTS.assignments, payload);
    return data;
  },
  async update(assignmentId, payload) {
    const { data } = await http.put(ENDPOINTS.assignment(assignmentId), payload);
    return data;
  },
  async publish(assignmentId, lecturerId) {
    const { data } = await http.post(ENDPOINTS.publishAssignment(assignmentId), {
      lecturer_id: lecturerId,
    });
    return data;
  },
  async close(assignmentId, lecturerId) {
    const { data } = await http.post(ENDPOINTS.closeAssignment(assignmentId), {
      lecturer_id: lecturerId,
    });
    return data;
  },
  // The backend expects lecturer_id as a query parameter for deletes.
  async remove(assignmentId, lecturerId) {
    const { data } = await http.delete(ENDPOINTS.assignment(assignmentId), {
      params: { lecturer_id: lecturerId },
    });
    return data;
  },
};
