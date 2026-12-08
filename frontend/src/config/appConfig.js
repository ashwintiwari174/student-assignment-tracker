// The API paths in `services/api/endpoints.js` already include the `/api`
// prefix, so the base URL must be the origin only. Tolerate a trailing slash or
// a `/api` suffix in case the deployed URL is pasted verbatim.
const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL || '';
const apiBaseUrl = rawApiBaseUrl.replace(/\/+$/, '').replace(/\/api$/, '');

export const appConfig = {
  name: 'Student Assignment Tracker',
  shortName: 'Assignment Tracker',
  apiBaseUrl,
  requestTimeout: 15000,
  sessionStorageKey: 'sat.session.v1',
};
