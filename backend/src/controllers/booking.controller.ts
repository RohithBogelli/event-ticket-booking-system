import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../domain/errors.js';
import { BookingService } from '../services/booking.service.js';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  bookEvent = (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const tickets = req.body?.tickets;
      const result = this.bookingService.bookTickets(req.user.id, String(req.params.id), tickets);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  getMyBookings = (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const bookings = this.bookingService.getMyBookings(req.user.id);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  };

  cancelBooking = (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const result = this.bookingService.cancelBooking(req.user.id, String(req.params.id));
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
