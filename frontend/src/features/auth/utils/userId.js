/**
 * The API requires a client-supplied user_id and exposes no generator.
 * Users never type it, so we generate a short role-prefixed identifier.
 */
export function generateUserId(prefix) {
  const random =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 10)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${random}`;
}
