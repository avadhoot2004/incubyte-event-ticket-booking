import { apiClient } from './apiClient.js';

export function bookTickets(eventId, tickets) {
  return apiClient.post(`/events/${eventId}/book`, { tickets });
}

export function getMyBookings() {
  return apiClient.get('/bookings/me');
}

export function cancelBooking(bookingId) {
  return apiClient.post(`/bookings/${bookingId}/cancel`);
}
