export const APP_TIMEZONE = 'Asia/Kolkata';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * Returns the current instant as a Date object.
 */
export function nowInstant() {
  return new Date();
}

/**
 * Checks whether an event has already started: now >= event.dateTime.
 * Both instants are compared in UTC epoch milliseconds (representing IST Asia/Kolkata instants).
 */
export function hasEventStarted(eventDateTime, referenceNow = nowInstant()) {
  const eventMs = new Date(eventDateTime).getTime();
  const nowMs = new Date(referenceNow).getTime();
  return nowMs >= eventMs;
}

/**
 * Formats a Date instant into an ISO-8601 string with +05:30 (Asia/Kolkata) offset.
 */
export function toISTIsoString(date) {
  const d = new Date(date);
  const istDate = new Date(d.getTime() + IST_OFFSET_MS);
  return istDate.toISOString().replace('Z', '+05:30');
}
