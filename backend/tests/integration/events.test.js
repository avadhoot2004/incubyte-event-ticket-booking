import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import Event from '../../src/modules/events/event.model.js';
import { seedAdmin } from '../../src/seeds/adminSeed.js';
import { startTestDB, clearTestDB, stopTestDB } from '../helpers/mongoTestEnv.js';

function futureIso(hoursAhead = 24) {
  return new Date(Date.now() + hoursAhead * 60 * 60 * 1000).toISOString();
}

function pastIso(hoursAgo = 2) {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

describe('Module C — Event Management & Search', () => {
  let adminToken;
  let userToken;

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

    const userReg = await request(app).post('/api/auth/register').send({
      name: 'Customer',
      email: 'customer@test.com',
      password: 'UserPassword123!',
    });
    userToken = userReg.body.data.token;
  });

  afterAll(async () => {
    await stopTestDB();
  });

  const validEventPayload = () => ({
    eventCode: 'CONF-2026-01',
    name: 'Craftsmanship Summit',
    venue: 'Ahmedabad Convention Center',
    category: 'conference',
    dateTime: futureIso(48),
    ticketPrice: 499,
    seatsAvailable: 100,
  });

  describe('POST /api/events', () => {
    it('allows admin to create an event and allows free events (ticketPrice = 0)', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEventPayload(), ticketPrice: 0 });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.event.eventCode).toBe('CONF-2026-01');
      expect(res.body.data.event.ticketPrice).toBe(0);
    });

    it('rejects non-admin with 403 FORBIDDEN and unauthenticated with 401 UNAUTHORIZED', async () => {
      const unauthRes = await request(app).post('/api/events').send(validEventPayload());
      expect(unauthRes.status).toBe(401);

      const userRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(validEventPayload());
      expect(userRes.status).toBe(403);
      expect(userRes.body.error.code).toBe('FORBIDDEN');
    });

    it('rejects duplicate eventCode with 409 DUPLICATE_EVENT_CODE', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload());

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEventPayload(), name: 'Another Event' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    });

    it('rejects invalid category, seatsAvailable < 1, or past dateTime', async () => {
      const badCat = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEventPayload(), category: 'workshop' });
      expect(badCat.status).toBe(400);

      const zeroSeats = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEventPayload(), seatsAvailable: 0 });
      expect(zeroSeats.status).toBe(400);

      const pastEvent = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEventPayload(), dateTime: pastIso(1) });
      expect(pastEvent.status).toBe(400);
    });
  });

  describe('GET /api/events & GET /api/events/search (Protected)', () => {
    it('requires JWT authentication for both GET /api/events and GET /api/events/search', async () => {
      const listUnauth = await request(app).get('/api/events');
      expect(listUnauth.status).toBe(401);

      const searchUnauth = await request(app).get('/api/events/search?name=craft');
      expect(searchUnauth.status).toBe(401);
    });

    it('returns only upcoming non-deleted events on GET /api/events', async () => {
      await Event.create([
        { ...validEventPayload(), eventCode: 'UP-1', name: 'Upcoming One', dateTime: futureIso(20) },
        { ...validEventPayload(), eventCode: 'PAST-1', name: 'Past One', dateTime: pastIso(5) },
        { ...validEventPayload(), eventCode: 'DEL-1', name: 'Deleted One', dateTime: futureIso(30), isDeleted: true },
      ]);

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.events).toHaveLength(1);
      expect(res.body.data.events[0].eventCode).toBe('UP-1');
    });

    it('searches with AND logic, case-insensitive partial name/venue, and excludes soft-deleted events', async () => {
      await Event.create([
        {
          ...validEventPayload(),
          eventCode: 'CON-1',
          name: 'Indie Rock Night',
          venue: 'Mumbai Arena',
          category: 'concert',
          ticketPrice: 800,
        },
        {
          ...validEventPayload(),
          eventCode: 'CON-2',
          name: 'Indie Jazz Evening',
          venue: 'Delhi Hall',
          category: 'concert',
          ticketPrice: 1200,
        },
        {
          ...validEventPayload(),
          eventCode: 'CON-DEL',
          name: 'Indie Rock Deleted',
          venue: 'Mumbai Arena',
          category: 'concert',
          ticketPrice: 500,
          isDeleted: true,
        },
      ]);

      const res = await request(app)
        .get('/api/events/search?name=indie&venue=mumbai&category=concert&maxPrice=900')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.events).toHaveLength(1);
      expect(res.body.data.events[0].eventCode).toBe('CON-1');
    });

    it('filters events on or after startDate', async () => {
      const earlierDate = futureIso(10);
      const laterDate = futureIso(40);
      await Event.create([
        { ...validEventPayload(), eventCode: 'EARLY-1', dateTime: earlierDate },
        { ...validEventPayload(), eventCode: 'LATE-1', dateTime: laterDate },
      ]);

      const res = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(laterDate)}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.events).toHaveLength(1);
      expect(res.body.data.events[0].eventCode).toBe('LATE-1');
    });

    it('filters events on or before endDate', async () => {
      const earlierDate = futureIso(10);
      const laterDate = futureIso(40);
      await Event.create([
        { ...validEventPayload(), eventCode: 'EARLY-2', dateTime: earlierDate },
        { ...validEventPayload(), eventCode: 'LATE-2', dateTime: laterDate },
      ]);

      const res = await request(app)
        .get(`/api/events/search?endDate=${encodeURIComponent(earlierDate)}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.events).toHaveLength(1);
      expect(res.body.data.events[0].eventCode).toBe('EARLY-2');
    });

    it('rejects invalid price range (minPrice > maxPrice) with 400 VALIDATION_ERROR', async () => {
      const res = await request(app)
        .get('/api/events/search?minPrice=1000&maxPrice=500')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        success: false,
        error: { code: 'VALIDATION_ERROR' },
      });
      expect(res.body.message).toBeTypeOf('string');
    });

    it('rejects invalid date range (startDate > endDate) with 400 VALIDATION_ERROR', async () => {
      const start = futureIso(48);
      const end = futureIso(24);
      const res = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        success: false,
        error: { code: 'VALIDATION_ERROR' },
      });
      expect(res.body.message).toBeTypeOf('string');
    });
  });

  describe('PUT /api/events/:id, DELETE /api/events/:id, POST /api/events/:id/add-seats', () => {
    it('partially updates event, preserves omitted fields, and excludes seatsAvailable', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload());
      const eventId = created.body.data.event.id;

      const badPut = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seatsAvailable: 500 });
      expect(badPut.status).toBe(400);

      const goodPut = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Summit Name' });

      expect(goodPut.status).toBe(200);
      expect(goodPut.body.data.event.name).toBe('Updated Summit Name');
      expect(goodPut.body.data.event.venue).toBe('Ahmedabad Convention Center');
      expect(goodPut.body.data.event.seatsAvailable).toBe(100);
    });

    it('rejects updating an event to an eventCode already used by another event with 409 DUPLICATE_EVENT_CODE', async () => {
      const [first, second] = await Event.create([
        { ...validEventPayload(), eventCode: 'CODE-ONE' },
        { ...validEventPayload(), eventCode: 'CODE-TWO' },
      ]);

      const res = await request(app)
        .put(`/api/events/${second._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: first.eventCode });

      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({
        success: false,
        error: { code: 'DUPLICATE_EVENT_CODE' },
      });
      expect(res.body.message).toBeTypeOf('string');
    });

    it('rejects updating a soft-deleted event with 404 NOT_FOUND', async () => {
      const deletedEvent = await Event.create({
        ...validEventPayload(),
        eventCode: 'SOFT-DEL-1',
        isDeleted: true,
        deletedAt: new Date(),
      });

      const res = await request(app)
        .put(`/api/events/${deletedEvent._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Should Not Update' });

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({
        success: false,
        error: { code: 'NOT_FOUND' },
      });
      expect(res.body.message).toBeTypeOf('string');
    });

    it('soft-deletes an event so it disappears from listings', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload());
      const eventId = created.body.data.event.id;

      const delRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const dbEvent = await Event.findById(eventId);
      expect(dbEvent.isDeleted).toBe(true);
      expect(dbEvent.deletedAt).not.toBeNull();

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.body.data.events).toHaveLength(0);
    });

    it('adds positive whole-number seats and rejects soft-deleted or started events', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload());
      const eventId = created.body.data.event.id;

      const badSeats = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badSeats.status).toBe(400);

      const addRes = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(addRes.status).toBe(200);
      expect(addRes.body.data.event.seatsAvailable).toBe(150);

      const pastEvent = await Event.create({
        ...validEventPayload(),
        eventCode: 'STARTED-1',
        dateTime: pastIso(1),
      });
      const addPast = await request(app)
        .post(`/api/events/${pastEvent._id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });
      expect(addPast.status).toBe(400);
      expect(addPast.body.error.code).toBe('PAST_EVENT_ERROR');

      await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      const addDeleted = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });
      expect(addDeleted.status).toBe(404);
    });
  });
});
