import express from 'express';
import cors from 'cors';
import env from './config/env.js';
import { APP_TIMEZONE } from './config/time.js';
import { sendSuccess } from './utils/response.js';
import authRoutes from './modules/auth/auth.routes.js';
import eventRoutes from './modules/events/event.routes.js';
import bookingRoutes from './modules/bookings/booking.routes.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();

app.use(cors({ origin: env.corsOrigin }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  sendSuccess(res, 200, 'Service is healthy', {
    status: 'ok',
    timezone: APP_TIMEZONE,
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
