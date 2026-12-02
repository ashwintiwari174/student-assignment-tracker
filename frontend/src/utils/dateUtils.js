import { format, formatDistanceToNowStrict, isToday, isTomorrow, isValid, parseISO } from 'date-fns';

/**
 * The API returns date-only values (`YYYY-MM-DD`). Parsing them with
 * `new Date(str)` treats them as UTC and can shift the day in local time,
 * so we build a local Date explicitly.
 */
export function parseDateOnly(value) {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
  if (!match) {
    const parsed = parseISO(value);
    return isValid(parsed) ? parsed : null;
  }
  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return isValid(date) ? date : null;
}

export function formatDate(value, fallback = '—') {
  const date = parseDateOnly(value);
  return date ? format(date, 'dd MMM yyyy') : fallback;
}

export function formatDateTime(value, fallback = '—') {
  if (!value) return fallback;
  const date = parseISO(String(value));
  return isValid(date) ? format(date, 'dd MMM yyyy, HH:mm') : formatDate(value, fallback);
}

export function toDateInputValue(value) {
  const date = parseDateOnly(value);
  return date ? format(date, 'yyyy-MM-dd') : '';
}

export function daysUntil(value) {
  const date = parseDateOnly(value);
  if (!date) return null;
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((date.getTime() - start.getTime()) / 86400000);
}

export function isOverdue(dueDate) {
  const days = daysUntil(dueDate);
  return days !== null && days < 0;
}

export function deadlineLabel(dueDate) {
  const days = daysUntil(dueDate);
  if (days === null) return 'No due date';
  const date = parseDateOnly(dueDate);
  if (days < 0) return `${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} overdue`;
  if (isToday(date)) return 'Due today';
  if (isTomorrow(date)) return 'Due tomorrow';
  if (days === 0) return 'Due today';
  return `Due in ${days} day${days === 1 ? '' : 's'}`;
}

export function relativeTime(value) {
  if (!value) return '';
  const date = parseISO(String(value));
  if (!isValid(date)) return '';
  return `${formatDistanceToNowStrict(date)} ago`;
}
