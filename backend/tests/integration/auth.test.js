import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import User from '../../src/modules/auth/user.model.js';
import { seedAdmin } from '../../src/seeds/adminSeed.js';
import { startTestDB, clearTestDB, stopTestDB } from '../helpers/mongoTestEnv.js';

describe('Module B — Authentication, Authorization & Admin Seed', () => {
  beforeAll(async () => {
    await startTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await stopTestDB();
  });

  describe('POST /api/auth/register', () => {
    it('registers a user with name, email, password (min 8 chars) and hashes password', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        password: 'StrongPassword123',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTypeOf('string');
      expect(res.body.data.user).toMatchObject({
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        role: 'user',
      });
      expect(res.body.data.user.passwordHash).toBeUndefined();

      const saved = await User.findOne({ email: 'aarav@example.com' }).select('+passwordHash');
      expect(saved).not.toBeNull();
      expect(saved.passwordHash).not.toBe('StrongPassword123');
    });

    it('forces role="user" even if role="admin" is passed in registration payload', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'StrongPassword123',
        role: 'admin',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('user');
    });

    it('rejects duplicate email with 409 EMAIL_ALREADY_EXISTS', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'dup@example.com',
        password: 'StrongPassword123',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'dup@example.com',
        password: 'StrongPassword123',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('rejects password shorter than 8 characters with 400 VALIDATION_ERROR', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Short Pass',
        email: 'short@example.com',
        password: 'short',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in registered user with email and password and returns JWT', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Login User',
        email: 'login@example.com',
        password: 'StrongPassword123',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'StrongPassword123',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTypeOf('string');
      expect(res.body.data.user.email).toBe('login@example.com');
    });

    it('rejects wrong password with 401 UNAUTHORIZED', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Login User',
        email: 'wrongpass@example.com',
        password: 'StrongPassword123',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'wrongpass@example.com',
        password: 'WrongPassword123',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('Repeatable Admin Seed', () => {
    it('creates initial admin from credentials and is idempotent on repeat runs', async () => {
      const creds = {
        name: 'Platform Admin',
        email: 'admin@incubyte.local',
        password: 'AdminPassword123!',
      };

      const firstRun = await seedAdmin(creds);
      const secondRun = await seedAdmin(creds);
      expect(firstRun.created).toBe(true);
      expect(secondRun.created).toBe(false);

      const admins = await User.find({ email: creds.email });
      expect(admins).toHaveLength(1);
      expect(admins[0].role).toBe('admin');

      const loginRes = await request(app).post('/api/auth/login').send({
        email: creds.email,
        password: creds.password,
      });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.data.user.role).toBe('admin');
    });

    it('throws an explicit error if configured admin email already belongs to a non-admin user', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Regular User',
        email: 'admin@incubyte.local',
        password: 'UserPassword123!',
      });

      await expect(
        seedAdmin({
          name: 'Platform Admin',
          email: 'admin@incubyte.local',
          password: 'AdminPassword123!',
        })
      ).rejects.toThrow(/non-admin user/i);
    });
  });
});
