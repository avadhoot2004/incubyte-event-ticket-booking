import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';

describe('Module A — Backend Foundation (Health & Not Found)', () => {
  it('GET /api/health returns 200 with standardized success envelope', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'Service is healthy',
      data: {
        status: 'ok',
        timezone: 'Asia/Kolkata',
      },
    });
  });

  it('GET /api/non-existent-route returns 404 with standardized error envelope', async () => {
    const res = await request(app).get('/api/non-existent-route');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: 'Route not found',
      error: {
        code: 'NOT_FOUND',
      },
    });
  });
});
