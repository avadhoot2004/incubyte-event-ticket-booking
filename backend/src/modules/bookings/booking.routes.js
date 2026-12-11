import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { myBookings, cancel } from './booking.controller.js';

const router = Router();

router.use(authenticate);

router.get('/me', myBookings);
router.post('/:id/cancel', cancel);

export default router;
