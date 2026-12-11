import { bookTickets, getUserBookings, cancelBooking } from './booking.service.js';
import { sendSuccess } from '../../utils/response.js';

export async function book(req, res, next) {
  try {
    const booking = await bookTickets(req.user.id, req.params.id, req.validatedBody.tickets);
    return sendSuccess(res, 201, 'Booking confirmed', { booking });
  } catch (err) {
    return next(err);
  }
}

export async function myBookings(req, res, next) {
  try {
    const bookings = await getUserBookings(req.user.id);
    return sendSuccess(res, 200, 'Bookings fetched', { bookings });
  } catch (err) {
    return next(err);
  }
}

export async function cancel(req, res, next) {
  try {
    const booking = await cancelBooking(req.user.id, req.params.id);
    return sendSuccess(res, 200, 'Booking cancelled', { booking });
  } catch (err) {
    return next(err);
  }
}
