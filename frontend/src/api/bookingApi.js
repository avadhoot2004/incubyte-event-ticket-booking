import { apiClient } from './apiClient.js';

export function bookTickets(eventId, tickets) {
  return apiClient.post(`/events/${eventId}/book`, { tickets });
}
