import mongoose from 'mongoose';
import Booking from './booking.model.js';
import Event from '../events/event.model.js';
import { hasEventStarted, nowInstant } from '../../config/time.js';
import { AppError, ConflictError, ForbiddenError, NotFoundError } from '../../utils/AppError.js';

function formatBooking(booking, populatedEvent = null) {
  const result = {
    id: booking._id.toString(),
    userId: booking.userId.toString(),
    eventId:
      booking.eventId && booking.eventId._id
        ? booking.eventId._id.toString()
        : booking.eventId.toString(),
    tickets: booking.tickets,
    unitPriceAtBooking: booking.unitPriceAtBooking,
    totalPrice: booking.totalPrice,
    bookedAt: booking.bookedAt,
    status: booking.status,
    cancelledAt: booking.cancelledAt,
  };

  if (populatedEvent) {
    result.event = {
      id: populatedEvent._id.toString(),
      eventCode: populatedEvent.eventCode,
      name: populatedEvent.name,
      venue: populatedEvent.venue,
      category: populatedEvent.category,
      dateTime: populatedEvent.dateTime,
      ticketPrice: populatedEvent.ticketPrice,
      isDeleted: populatedEvent.isDeleted,
    };
  }

  return result;
}

export async function bookTickets(userId, eventId, tickets) {
  const session = await mongoose.startSession();
  let createdBooking;

  try {
    await session.withTransaction(async () => {
      const now = nowInstant();
      const event = await Event.findOne({ _id: eventId, isDeleted: false }).session(session);
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      if (hasEventStarted(event.dateTime, now)) {
        throw new AppError(
          'Cannot book tickets for an event that has already started',
          400,
          'PAST_EVENT_ERROR'
        );
      }

      const updatedEvent = await Event.findOneAndUpdate(
        {
          _id: eventId,
          isDeleted: false,
          dateTime: { $gt: now },
          seatsAvailable: { $gte: tickets },
        },
        { $inc: { seatsAvailable: -tickets } },
        { returnDocument: 'after', session }
      );

      if (!updatedEvent) {
        throw new ConflictError('Not enough seats available', 'INSUFFICIENT_SEATS');
      }

      const unitPriceAtBooking = updatedEvent.ticketPrice;
      const totalPrice = unitPriceAtBooking * tickets;

      const [booking] = await Booking.create(
        [
          {
            userId,
            eventId: updatedEvent._id,
            tickets,
            unitPriceAtBooking,
            totalPrice,
            bookedAt: now,
            status: 'confirmed',
          },
        ],
        { session }
      );

      createdBooking = booking;
    });
  } finally {
    await session.endSession();
  }

  return formatBooking(createdBooking);
}

export async function getUserBookings(userId) {
  const bookings = await Booking.find({ userId })
    .sort({ bookedAt: -1, _id: -1 })
    .populate('eventId');

  return bookings.map((booking) => {
    const populated =
      booking.eventId && booking.eventId._id ? booking.eventId : null;
    return formatBooking(booking, populated);
  });
}

export async function cancelBooking(userId, bookingId) {
  const session = await mongoose.startSession();
  let updatedBooking;

  try {
    await session.withTransaction(async () => {
      const now = nowInstant();
      const booking = await Booking.findById(bookingId).session(session);
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId.toString() !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (booking.status === 'cancelled') {
        throw new ConflictError('Booking is already cancelled', 'ALREADY_CANCELLED');
      }

      const event = await Event.findById(booking.eventId).session(session);
      if (event && hasEventStarted(event.dateTime, now)) {
        throw new AppError(
          'Cannot cancel a booking after the event has started',
          400,
          'CANCELLATION_WINDOW_CLOSED'
        );
      }

      const cancelled = await Booking.findOneAndUpdate(
        { _id: bookingId, userId, status: 'confirmed' },
        { $set: { status: 'cancelled', cancelledAt: now } },
        { returnDocument: 'after', session }
      );

      if (!cancelled) {
        throw new ConflictError('Booking is already cancelled', 'ALREADY_CANCELLED');
      }

      await Event.updateOne(
        { _id: booking.eventId },
        { $inc: { seatsAvailable: booking.tickets } },
        { session }
      );

      updatedBooking = cancelled;
    });
  } finally {
    await session.endSession();
  }

  return formatBooking(updatedBooking);
}
