import { apiClient } from './apiClient.js';

export function getEvents() {
  return apiClient.get('/events');
}

export function searchEvents(filters = {}) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(filters || {})) {
    if (value === undefined || value === null) {
      continue;
    }

    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed === '') {
        continue;
      }
      params.append(key, trimmed);
      continue;
    }

    params.append(key, String(value));
  }

  const query = params.toString();
  return apiClient.get(query ? `/events/search?${query}` : '/events/search');
}
