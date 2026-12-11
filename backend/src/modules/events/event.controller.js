import {
  createEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
  softDeleteEvent,
  addSeatsToEvent,
} from './event.service.js';
import { sendSuccess } from '../../utils/response.js';

export async function create(req, res, next) {
  try {
    const event = await createEvent(req.validatedBody);
    return sendSuccess(res, 201, 'Event created', { event });
  } catch (err) {
    return next(err);
  }
}

export async function list(_req, res, next) {
  try {
    const events = await listUpcomingEvents();
    return sendSuccess(res, 200, 'Upcoming events fetched', { events });
  } catch (err) {
    return next(err);
  }
}

export async function search(req, res, next) {
  try {
    const events = await searchEvents(req.validatedQuery);
    return sendSuccess(res, 200, 'Search results fetched', { events });
  } catch (err) {
    return next(err);
  }
}

export async function update(req, res, next) {
  try {
    const event = await updateEvent(req.params.id, req.validatedBody);
    return sendSuccess(res, 200, 'Event updated', { event });
  } catch (err) {
    return next(err);
  }
}

export async function remove(req, res, next) {
  try {
    const result = await softDeleteEvent(req.params.id);
    return sendSuccess(res, 200, 'Event deleted', result);
  } catch (err) {
    return next(err);
  }
}

export async function addSeats(req, res, next) {
  try {
    const event = await addSeatsToEvent(req.params.id, req.validatedBody.seats);
    return sendSuccess(res, 200, 'Seats added', { event });
  } catch (err) {
    return next(err);
  }
}
