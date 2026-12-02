import { http } from '../../../services/api/http';
import { ENDPOINTS } from '../../../services/api/endpoints';

export const lecturerService = {
  async getProfile(lecturerId) {
    const { data } = await http.get(ENDPOINTS.lecturer(lecturerId));
    return data;
  },
  async updateProfile(lecturerId, payload) {
    const { data } = await http.put(ENDPOINTS.lecturer(lecturerId), payload);
    return data;
  },
};
