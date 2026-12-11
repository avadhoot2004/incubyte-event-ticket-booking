import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { seedAdmin } from '../../src/seeds/adminSeed.js';
import { startTestDB, clearTestDB, stopTestDB } from '../helpers/mongoTestEnv.js';

describe('Module E — End-to-End Backend Integration Flow', () => {
  beforeAll(async () => {
    await startTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await stopTestDB();
  });

  it('executes full Admin + Customer lifecycle with inventory integrity and standardized contracts', async () => {
    // 1. Seed admin idempotently
    await seedAdmin({
      name: 'Root Admin',
      email: 'root@incubyte.local',
      password: 'AdminPassword123!',
    });

    // 2. Admin logs in
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'root@incubyte.local',
      password: 'AdminPassword123!',
    });
    expect(adminLogin.status).toBe(200);
    const adminToken = adminLogin.body.data.token;

    // 3. Admin creates an upcoming event
    const futureDate = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'E2E-101',
        name: 'Incubyte Craft Fest',
        venue: 'Bengaluru Tech Park',
        category: 'conference',
        dateTime: futureDate,
        ticketPrice: 250,
        seatsAvailable: 10,
      });
    expect(createRes.status).toBe(201);
    const eventId = createRes.body.data.event.id;

    // 4. Customer registers
    const custReg = await request(app).post('/api/auth/register').send({
      name: 'Priya Nair',
      email: 'priya@example.com',
      password: 'CustomerPass123!',
    });
    expect(custReg.status).toBe(201);
    const custToken = custReg.body.data.token;

    // 5. Customer lists and searches events
    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${custToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.events).toHaveLength(1);

    const searchRes = await request(app)
      .get('/api/events/search?name=craft&venue=bengaluru&category=conference')
      .set('Authorization', `Bearer ${custToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.events).toHaveLength(1);

    // 6. Customer books 4 tickets (seatsAvailable: 10 -> 6)
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${custToken}`)
      .send({ tickets: 4 });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.booking.totalPrice).toBe(1000);
    const bookingId = bookRes.body.data.booking.id;

    // 7. Admin adds 20 seats (seatsAvailable: 6 -> 26)
    const addSeatsRes = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 20 });
    expect(addSeatsRes.status).toBe(200);
    expect(addSeatsRes.body.data.event.seatsAvailable).toBe(26);

    // 8. Customer cancels booking (seatsAvailable: 26 -> 30)
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${custToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.booking.status).toBe('cancelled');

    const afterCancelList = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${custToken}`);
    expect(afterCancelList.body.data.events[0].seatsAvailable).toBe(30);

    // 9. Admin soft-deletes event; customer still retains booking history
    const delRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(200);

    const myBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${custToken}`);
    expect(myBookings.status).toBe(200);
    expect(myBookings.body.data.bookings).toHaveLength(1);
    expect(myBookings.body.data.bookings[0].status).toBe('cancelled');
    expect(myBookings.body.data.bookings[0].event.eventCode).toBe('E2E-101');
  });
});
