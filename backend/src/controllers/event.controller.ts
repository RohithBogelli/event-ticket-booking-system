import { NextFunction, Request, Response } from 'express';
import { ValidationError } from '../domain/errors.js';
import { CreateEventInput, UpdateEventInput } from '../domain/types.js';
import { EventService } from '../services/event.service.js';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  listUpcoming = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      const events = this.eventService.listUpcomingEvents();
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  search = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const { name, venue, category, startDate, endDate, minPrice, maxPrice } = req.query;

      const parsedMinPrice = this.parseOptionalNumberQuery(minPrice, 'minPrice');
      const parsedMaxPrice = this.parseOptionalNumberQuery(maxPrice, 'maxPrice');

      const events = this.eventService.searchEvents({
        name: typeof name === 'string' ? name : undefined,
        venue: typeof venue === 'string' ? venue : undefined,
        category: typeof category === 'string' ? category : undefined,
        startDate: typeof startDate === 'string' ? startDate : undefined,
        endDate: typeof endDate === 'string' ? endDate : undefined,
        minPrice: parsedMinPrice,
        maxPrice: parsedMaxPrice,
      });

      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const input: CreateEventInput = {
        eventCode: (body.eventCode ?? body.event_code) as string,
        name: body.name as string,
        venue: body.venue as string,
        category: body.category as string,
        dateTime: (body.dateTime ?? body.date_time) as string,
        ticketPrice: Number(body.ticketPrice ?? body.ticket_price),
        seatsAvailable: Number(body.seatsAvailable ?? body.seats_available),
      };
      const event = this.eventService.createEvent(input);
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  };

  update = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const input: UpdateEventInput = {};

      if (body.eventCode !== undefined || body.event_code !== undefined) {
        input.eventCode = (body.eventCode ?? body.event_code) as string;
      }
      if (body.name !== undefined) input.name = body.name as string;
      if (body.venue !== undefined) input.venue = body.venue as string;
      if (body.category !== undefined) input.category = body.category as string;
      if (body.dateTime !== undefined || body.date_time !== undefined) {
        input.dateTime = (body.dateTime ?? body.date_time) as string;
      }
      if (body.ticketPrice !== undefined || body.ticket_price !== undefined) {
        input.ticketPrice = Number(body.ticketPrice ?? body.ticket_price);
      }
      if (body.seatsAvailable !== undefined || body.seats_available !== undefined) {
        input.seatsAvailable = Number(body.seatsAvailable ?? body.seats_available);
      }

      const event = this.eventService.updateEvent(String(req.params.id), input);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  delete = (req: Request, res: Response, next: NextFunction): void => {
    try {
      this.eventService.deleteEvent(String(req.params.id));
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  };

  addSeats = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const seats = req.body?.seats;
      const event = this.eventService.addSeats(String(req.params.id), seats);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  private parseOptionalNumberQuery(raw: unknown, fieldName: string): number | undefined {
    if (raw === undefined || raw === '') {
      return undefined;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      throw new ValidationError(`${fieldName} must be a valid number`);
    }
    return parsed;
  }
}
