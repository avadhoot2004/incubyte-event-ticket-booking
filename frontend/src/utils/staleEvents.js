const STALE_EVENTS_KEY = 'incubyte_stale_events';

function readStaleIds() {
  try {
    const raw = sessionStorage.getItem(STALE_EVENTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function markEventStale(eventId) {
  if (!eventId) return;
  try {
    const ids = readStaleIds();
    if (!ids.includes(eventId)) {
      sessionStorage.setItem(STALE_EVENTS_KEY, JSON.stringify([...ids, eventId]));
    }
  } catch {
    // Ignore storage access errors
  }
}

export function isEventStale(eventId) {
  if (!eventId) return false;
  return readStaleIds().includes(eventId);
}

export function clearStaleEvent(eventId) {
  if (!eventId) return;
  try {
    const ids = readStaleIds();
    if (!ids.includes(eventId)) {
      return;
    }
    const remaining = ids.filter((id) => id !== eventId);
    if (remaining.length === 0) {
      sessionStorage.removeItem(STALE_EVENTS_KEY);
    } else {
      sessionStorage.setItem(STALE_EVENTS_KEY, JSON.stringify(remaining));
    }
  } catch {
    // Ignore storage access errors
  }
}
