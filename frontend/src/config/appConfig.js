export const appConfig = {
  name: 'Student Assignment Tracker',
  shortName: 'Assignment Tracker',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '',
  requestTimeout: 15000,
  sessionStorageKey: 'sat.session.v1',
};
