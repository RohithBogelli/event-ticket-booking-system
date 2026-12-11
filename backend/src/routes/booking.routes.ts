import { RequestHandler, Router } from 'express';
import { BookingController } from '../controllers/booking.controller.js';

export function createBookingRouter(
  controller: BookingController,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', controller.getMyBookings);
  router.post('/:id/cancel', controller.cancelBooking);

  return router;
}
