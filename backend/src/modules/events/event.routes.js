import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validateBody, validateQuery } from '../../middleware/validateRequest.js';
import {
  createEventSchema,
  updateEventSchema,
  searchEventsSchema,
  addSeatsSchema,
} from './event.validation.js';
import { create, list, search, update, remove, addSeats } from './event.controller.js';
import { bookTicketsSchema } from '../bookings/booking.validation.js';
import { book } from '../bookings/booking.controller.js';

const router = Router();

// All /api/events endpoints require authentication (Events (Protected))
router.use(authenticate);

router.get('/', list);
router.get('/search', validateQuery(searchEventsSchema), search);

router.post('/', requireRole('admin'), validateBody(createEventSchema), create);
router.put('/:id', requireRole('admin'), validateBody(updateEventSchema), update);
router.delete('/:id', requireRole('admin'), remove);
router.post('/:id/add-seats', requireRole('admin'), validateBody(addSeatsSchema), addSeats);
router.post('/:id/book', validateBody(bookTicketsSchema), book);

export default router;
