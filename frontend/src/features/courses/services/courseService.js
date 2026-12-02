import { http } from '../../../services/api/http';
import { ENDPOINTS } from '../../../services/api/endpoints';

export const courseService = {
  async list({ activeOnly = false } = {}) {
    const { data } = await http.get(ENDPOINTS.courses, {
      params: activeOnly ? { active_only: true } : undefined,
    });
    return data;
  },
  async get(courseId) {
    const { data } = await http.get(ENDPOINTS.course(courseId));
    return data;
  },
  async create(payload) {
    const { data } = await http.post(ENDPOINTS.courses, payload);
    return data;
  },
  async deactivate(courseId) {
    const { data } = await http.post(ENDPOINTS.deactivateCourse(courseId));
    return data;
  },
};
