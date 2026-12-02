import axios from 'axios';
import { appConfig } from '../../config/appConfig';
import { normalizeApiError } from './apiErrorHandler';

export const http = axios.create({
  baseURL: appConfig.apiBaseUrl,
  timeout: appConfig.requestTimeout,
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.request.use((config) => config);

http.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error)),
);
