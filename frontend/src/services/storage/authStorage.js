import { appConfig } from '../../config/appConfig';

function safeParse(raw) {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const authStorage = {
  getSession() {
    return safeParse(window.localStorage.getItem(appConfig.sessionStorageKey));
  },
  setSession(session) {
    window.localStorage.setItem(appConfig.sessionStorageKey, JSON.stringify(session));
  },
  clearSession() {
    window.localStorage.removeItem(appConfig.sessionStorageKey);
  },
};
