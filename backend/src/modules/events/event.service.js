import Event from './event.model.js';
import { hasEventStarted, nowInstant } from '../../config/time.js';
import { AppError, ConflictError, NotFoundError, ValidationError } from '../../utils/AppError.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function formatEvent(event) {
  return {
    id: event._id.toString(),
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime,
    ticketPrice: event.ticketPrice,
    seatsAvailable: event.seatsAvailable,
    isDeleted: event.isDeleted,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

export async function createEvent(payload) {
  if (hasEventStarted(payload.dateTime)) {
    throw new ValidationError('Event dateTime must be in the future (Asia/Kolkata)');
  }

  const existing = await Event.findOne({ eventCode: payload.eventCode });
  if (existing) {
    throw new ConflictError('Event code already exists', 'DUPLICATE_EVENT_CODE');
  }

  const event = await Event.create({
    ...payload,
    dateTime: new Date(payload.dateTime),
  });

  return formatEvent(event);
}

export async function listUpcomingEvents() {
  const now = nowInstant();
  const events = await Event.find({
    isDeleted: false,
    dateTime: { $gt: now },
  }).sort({ dateTime: 1 });

  return events.map(formatEvent);
}

export async function searchEvents(filters) {
  const query = { isDeleted: false };

  if (filters.name) {
    query.name = { $regex: escapeRegex(filters.name), $options: 'i' };
  }
  if (filters.venue) {
    query.venue = { $regex: escapeRegex(filters.venue), $options: 'i' };
  }
  if (filters.category) {
    query.category = filters.category;
  }
  if (filters.startDate || filters.endDate) {
    query.dateTime = {};
    if (filters.startDate) {
      query.dateTime.$gte = new Date(filters.startDate);
    }
    if (filters.endDate) {
      query.dateTime.$lte = new Date(filters.endDate);
    }
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    query.ticketPrice = {};
    if (filters.minPrice !== undefined) {
      query.ticketPrice.$gte = filters.minPrice;
    }
    if (filters.maxPrice !== undefined) {
      query.ticketPrice.$lte = filters.maxPrice;
    }
  }

  const events = await Event.find(query).sort({ dateTime: 1 });
  return events.map(formatEvent);
}

export async function updateEvent(eventId, updates) {
  const event = await Event.findOne({ _id: eventId, isDeleted: false });
  if (!event) {
    throw new NotFoundError('Event not found');
  }

  if (updates.eventCode && updates.eventCode !== event.eventCode) {
    const duplicate = await Event.findOne({
      eventCode: updates.eventCode,
      _id: { $ne: event._id },
    });
    if (duplicate) {
      throw new ConflictError('Event code already exists', 'DUPLICATE_EVENT_CODE');
    }
  }

  Object.assign(event, {
    ...updates,
    ...(updates.dateTime ? { dateTime: new Date(updates.dateTime) } : {}),
  });

  await event.validate();
  await event.save();

  return formatEvent(event);
}

export async function softDeleteEvent(eventId) {
  const event = await Event.findOneAndUpdate(
    { _id: eventId, isDeleted: false },
    { $set: { isDeleted: true, deletedAt: nowInstant() } },
    { returnDocument: 'after' }
  );

  if (!event) {
    throw new NotFoundError('Event not found');
  }

  return { id: event._id.toString() };
}

export async function addSeatsToEvent(eventId, seats) {
  const existing = await Event.findOne({ _id: eventId, isDeleted: false });
  if (!existing) {
    throw new NotFoundError('Event not found');
  }

  if (hasEventStarted(existing.dateTime)) {
    throw new AppError('Cannot add seats to an event that has already started', 400, 'PAST_EVENT_ERROR');
  }
  const updated = await Event.findOneAndUpdate(
    { _id: eventId, isDeleted: false, dateTime: { $gt: nowInstant() } },
    { $inc: { seatsAvailable: seats } },
    { returnDocument: 'after' }
  );

  if (!updated) {
    throw new NotFoundError('Event not found');
  }

  return formatEvent(updated);
}
