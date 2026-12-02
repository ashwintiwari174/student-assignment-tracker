import { http } from '../../../services/api/http';
import { ENDPOINTS } from '../../../services/api/endpoints';

export const authService = {
  async login({ email, password, role }) {
    const { data } = await http.post(ENDPOINTS.login, { email, password, role });
    return data;
  },

  async fetchProfile({ user_id, role }) {
    const url = role === 'LECTURER' ? ENDPOINTS.lecturer(user_id) : ENDPOINTS.student(user_id);
    const { data } = await http.get(url);
    return data;
  },

  async registerStudent(payload) {
    const { data } = await http.post(ENDPOINTS.students, payload);
    return data;
  },

  async registerLecturer(payload) {
    const { data } = await http.post(ENDPOINTS.lecturers, payload);
    return data;
  },
};
