import { RequestHandler, Router } from 'express';
import { BookingController } from '../controllers/booking.controller.js';
import { EventController } from '../controllers/event.controller.js';
import { requireRole } from '../middleware/auth.middleware.js';

export function createEventRouter(
  controller: EventController,
  bookingController: BookingController,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/', controller.listUpcoming);
  router.get('/search', controller.search);
  router.post('/', requireRole('admin'), controller.create);
  router.put('/:id', requireRole('admin'), controller.update);
  router.delete('/:id', requireRole('admin'), controller.delete);
  router.post('/:id/add-seats', requireRole('admin'), controller.addSeats);
  router.post('/:id/book', bookingController.bookEvent);

  return router;
}
