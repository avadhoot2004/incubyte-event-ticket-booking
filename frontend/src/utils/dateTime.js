export const APP_TIMEZONE = 'Asia/Kolkata';

const istFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: APP_TIMEZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

export function formatISTDateTime(dateTime) {
  if (!dateTime) {
    return '';
  }

  const date = new Date(dateTime);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return `${istFormatter.format(date)} IST`;
}

export function hasEventStarted(dateTime, referenceNow = new Date()) {
  if (!dateTime) {
    return false;
  }

  const eventMs = new Date(dateTime).getTime();
  const nowMs = new Date(referenceNow).getTime();

  if (Number.isNaN(eventMs) || Number.isNaN(nowMs)) {
    return false;
  }

  return nowMs >= eventMs;
}
