import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import Event from '../../src/modules/events/event.model.js';
import Booking from '../../src/modules/bookings/booking.model.js';
import { seedAdmin } from '../../src/seeds/adminSeed.js';
import { startTestDB, clearTestDB, stopTestDB } from '../helpers/mongoTestEnv.js';

function futureIso(hoursAhead = 24) {
  return new Date(Date.now() + hoursAhead * 60 * 60 * 1000).toISOString();
}

function pastIso(hoursAgo = 2) {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

describe('Module D — Booking Engine, Cancellation & Concurrency', () => {
  let adminToken;
  let user1Token;
  let user2Token;

  beforeAll(async () => {
    await startTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();

    await seedAdmin({
      name: 'Admin',
      email: 'admin@test.com',
      password: 'AdminPassword123!',
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@test.com',
      password: 'AdminPassword123!',
    });
    adminToken = adminLogin.body.data.token;

    const u1 = await request(app).post('/api/auth/register').send({
      name: 'User One',
      email: 'user1@test.com',
      password: 'UserPassword123!',
    });
    user1Token = u1.body.data.token;

    const u2 = await request(app).post('/api/auth/register').send({
      name: 'User Two',
      email: 'user2@test.com',
      password: 'UserPassword123!',
    });
    user2Token = u2.body.data.token;
  });

  afterAll(async () => {
    await stopTestDB();
  });

  async function createSampleEvent(overrides = {}) {
    const event = await Event.create({
      eventCode: `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      name: 'Tech Conference',
      venue: 'Pune Hub',
      category: 'conference',
      dateTime: futureIso(48),
      ticketPrice: 500,
      seatsAvailable: 10,
      ...overrides,
    });
    return event;
  }

  describe('POST /api/events/:id/book', () => {
    it('books tickets, decrements seatsAvailable, and snapshots totalPrice', async () => {
      const event = await createSampleEvent({ ticketPrice: 500, seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.data.booking.tickets).toBe(3);
      expect(res.body.data.booking.totalPrice).toBe(1500);
      expect(res.body.data.booking.status).toBe('confirmed');

      // Update event price afterwards; booking totalPrice snapshot must stay 1500
      await request(app)
        .put(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 999 });

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.seatsAvailable).toBe(7);

      const savedBooking = await Booking.findById(res.body.data.booking.id);
      expect(savedBooking.totalPrice).toBe(1500);
    });

    it('allows Admins to book tickets too (Decision #3)', async () => {
      const event = await createSampleEvent({ seatsAvailable: 5 });

      const res = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(201);
      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.seatsAvailable).toBe(3);
    });

    it('rejects invalid ticket counts (0, negative, fractional) and > seatsAvailable without changing seats', async () => {
      const event = await createSampleEvent({ seatsAvailable: 4 });

      for (const bad of [0, -2, 1.5]) {
        const res = await request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${user1Token}`)
          .send({ tickets: bad });
        expect(res.status).toBe(400);
      }

      const overRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 5 });
      expect(overRes.status).toBe(409);
      expect(overRes.body.error.code).toBe('INSUFFICIENT_SEATS');

      const refreshed = await Event.findById(event._id);
      expect(refreshed.seatsAvailable).toBe(4);
    });

    it('rejects booking for past or soft-deleted events', async () => {
      const pastEvent = await createSampleEvent({ dateTime: pastIso(1) });
      const pastRes = await request(app)
        .post(`/api/events/${pastEvent._id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1 });
      expect(pastRes.status).toBe(400);
      expect(pastRes.body.error.code).toBe('PAST_EVENT_ERROR');

      const deletedEvent = await createSampleEvent({ isDeleted: true });
      const delRes = await request(app)
        .post(`/api/events/${deletedEvent._id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1 });
      expect(delRes.status).toBe(404);
    });
  });

  describe('Concurrent Booking Protection', () => {
    it('prevents overselling when multiple requests race for the last seats', async () => {
      const event = await createSampleEvent({ seatsAvailable: 2 });

      const requests = Array.from({ length: 5 }, () =>
        request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${user1Token}`)
          .send({ tickets: 1 })
      );

      const results = await Promise.all(requests);
      const successes = results.filter((r) => r.status === 201);
      const conflicts = results.filter((r) => r.status === 409);

      expect(successes).toHaveLength(2);
      expect(conflicts).toHaveLength(3);

      const refreshed = await Event.findById(event._id);
      expect(refreshed.seatsAvailable).toBe(0);

      const bookingsCount = await Booking.countDocuments({ eventId: event._id, status: 'confirmed' });
      expect(bookingsCount).toBe(2);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns bookings newest-first and retains soft-deleted event info', async () => {
      const event1 = await createSampleEvent({ eventCode: 'E1', name: 'First Event' });
      const event2 = await createSampleEvent({ eventCode: 'E2', name: 'Second Event' });

      await request(app)
        .post(`/api/events/${event1._id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1 });

      await request(app)
        .post(`/api/events/${event2._id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });

      // Soft-delete event1
      await request(app)
        .delete(`/api/events/${event1._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.bookings).toHaveLength(2);
      expect(res.body.data.bookings[0].event.name).toBe('Second Event');
      expect(res.body.data.bookings[1].event.name).toBe('First Event');
    });

    it('cancels booking, restores seats, preserves record, and blocks duplicate cancel / other users / started events', async () => {
      const event = await createSampleEvent({ seatsAvailable: 5 });

      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.data.booking.id;

      // Another user cannot cancel
      const otherCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user2Token}`);
      expect(otherCancel.status).toBe(403);

      // Owner cancels
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.booking.status).toBe('cancelled');

      const afterCancelEvent = await Event.findById(event._id);
      expect(afterCancelEvent.seatsAvailable).toBe(5);

      // Duplicate cancellation rejected and seats NOT restored twice
      const dupCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(dupCancel.status).toBe(409);
      expect(dupCancel.body.error.code).toBe('ALREADY_CANCELLED');

      const afterDupEvent = await Event.findById(event._id);
      expect(afterDupEvent.seatsAvailable).toBe(5);

      // Booking record is preserved in DB and returned in /api/bookings/me
      const meRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(meRes.body.data.bookings).toHaveLength(1);
      expect(meRes.body.data.bookings[0].status).toBe('cancelled');

      // Cannot cancel after event has started
      const startedEvent = await createSampleEvent({ dateTime: futureIso(1), seatsAvailable: 5 });
      const bookStarted = await request(app)
        .post(`/api/events/${startedEvent._id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1 });
      await Event.findByIdAndUpdate(startedEvent._id, { dateTime: pastIso(1) });

      const lateCancel = await request(app)
        .post(`/api/bookings/${bookStarted.body.data.booking.id}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(lateCancel.status).toBe(400);
      expect(lateCancel.body.error.code).toBe('CANCELLATION_WINDOW_CLOSED');
    });

    it('prevents double seat restoration when two cancellation requests race simultaneously', async () => {
      const event = await createSampleEvent({ seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 3 });
      expect(bookRes.status).toBe(201);
      const bookingId = bookRes.body.data.booking.id;

      const afterBook = await Event.findById(event._id);
      expect(afterBook.seatsAvailable).toBe(7);

      const results = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${user1Token}`),
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${user1Token}`),
      ]);

      const successes = results.filter((r) => r.status === 200);
      const conflicts = results.filter((r) => r.status === 409);

      expect(successes).toHaveLength(1);
      expect(conflicts).toHaveLength(1);
      expect(conflicts[0].body.success).toBe(false);
      expect(conflicts[0].body.error.code).toBe('ALREADY_CANCELLED');

      const finalBooking = await Booking.findById(bookingId);
      expect(finalBooking.status).toBe('cancelled');

      const finalEvent = await Event.findById(event._id);
      expect(finalEvent.seatsAvailable).toBe(10);
    });
  });

  describe('Transaction Rollback on Persistence Failure', () => {
    it('rolls back seat decrement when Booking.create fails inside the active transaction', async () => {
      const event = await createSampleEvent({ seatsAvailable: 10 });
      let seatsInsideTxBeforeFailure = null;

      const createSpy = vi.spyOn(Booking, 'create').mockImplementationOnce(async (_docs, options) => {
        const inTxEvent = await Event.findById(event._id).session(options.session);
        seatsInsideTxBeforeFailure = inTxEvent.seatsAvailable;
        throw new Error('Simulated booking persistence failure');
      });

      let res;
      try {
        res = await request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${user1Token}`)
          .send({ tickets: 3 });
      } finally {
        createSpy.mockRestore();
      }

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');

      // Proves failure occurred AFTER the atomic seat decrement inside the transaction
      expect(seatsInsideTxBeforeFailure).toBe(7);

      // Proves MongoDB aborted the transaction and rolled back seatsAvailable + booking
      const afterRollbackEvent = await Event.findById(event._id);
      expect(afterRollbackEvent.seatsAvailable).toBe(10);

      const bookingCount = await Booking.countDocuments({ eventId: event._id });
      expect(bookingCount).toBe(0);
    });
  });
});
