import { http } from '../../../services/api/http';
import { ENDPOINTS } from '../../../services/api/endpoints';

export const studentService = {
  async getProfile(studentId) {
    const { data } = await http.get(ENDPOINTS.student(studentId));
    return data;
  },
  async updateProfile(studentId, payload) {
    const { data } = await http.put(ENDPOINTS.student(studentId), payload);
    return data;
  },
  async listStudents() {
    const { data } = await http.get(ENDPOINTS.students);
    return data;
  },
};
