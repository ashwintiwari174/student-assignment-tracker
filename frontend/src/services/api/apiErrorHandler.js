/**
 * Normalises every error shape this API produces:
 *  - HTTPException            -> { detail: "message" }
 *  - global exception handler -> { error: "X", detail: "message" }
 *  - FastAPI validation (422) -> { detail: [{ loc, msg, type }] }
 *  - network / timeout        -> no response
 */
export function normalizeApiError(error) {
  if (error?.isApiError) return error;

  const normalized = new Error('Something went wrong. Please try again.');
  normalized.isApiError = true;
  normalized.status = 0;
  normalized.fieldErrors = {};

  if (!error?.response) {
    normalized.message =
      error?.code === 'ECONNABORTED'
        ? 'The server took too long to respond. Please try again.'
        : 'Cannot reach the API. Make sure the backend is running on port 8000.';
    return normalized;
  }

  const { status, data } = error.response;
  normalized.status = status;

  const detail = data?.detail;

  if (typeof detail === 'string') {
    normalized.message = detail;
  } else if (Array.isArray(detail)) {
    normalized.message = 'Some fields are invalid. Please review the form.';
    detail.forEach((item) => {
      const field = Array.isArray(item?.loc)
        ? item.loc.filter((part) => part !== 'body' && part !== 'query').join('.')
        : null;
      if (field && !normalized.fieldErrors[field]) {
        normalized.fieldErrors[field] = item?.msg || 'Invalid value';
      }
    });
  } else if (detail && typeof detail === 'object') {
    normalized.message = detail.detail || detail.message || normalized.message;
  } else if (typeof data?.error === 'string') {
    normalized.message = data.detail || data.error;
  } else if (typeof data?.message === 'string') {
    normalized.message = data.message;
  }

  if (status === 401) normalized.message = detail || 'Please sign in again.';
  if (status === 403) normalized.message = detail || 'You do not have permission to do that.';
  if (status === 404) normalized.message = detail || 'That record could not be found.';
  if (status >= 500) normalized.message = 'The API hit an unexpected error. Please try again.';

  return normalized;
}

export function getErrorMessage(error, fallback = 'Something went wrong.') {
  if (!error) return fallback;
  return error.message || fallback;
}
