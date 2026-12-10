import { Router, Response, NextFunction } from 'express';
import { EventService } from '../services/event.service';
import { authenticate, requireAdmin } from '../middleware/auth';
import { AuthRequest } from '../types';

const router = Router();
const eventService = new EventService();

/**
 * GET /api/events
 * List all upcoming events (public).
 */
router.get('/', async (_req, res: Response, next: NextFunction) => {
  try {
    const events = await eventService.listEvents();
    res.json({ success: true, data: events });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/events/search
 * Search events by name, venue, category, date range, or price range (public).
 */
router.get('/search', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const events = await eventService.searchEvents(req.query as Record<string, string>);
    res.json({ success: true, data: events });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/events
 * Create a new event (Admin only).
 */
router.post('/', authenticate, requireAdmin, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const event = await eventService.createEvent(req.body);
    res.status(201).json({ success: true, data: event });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/events/:id
 * Update an event (Admin only).
 */
router.put('/:id', authenticate, requireAdmin, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const event = await eventService.updateEvent(req.params['id'] as string, req.body);
    res.json({ success: true, data: event });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/events/:id
 * Delete an event (Admin only).
 */
router.delete('/:id', authenticate, requireAdmin, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await eventService.deleteEvent(req.params['id'] as string);
    res.json({ success: true, message: 'Event deleted successfully' });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/events/:id/book
 * Book tickets for an event (authenticated users).
 */
router.post('/:id/book', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { BookingService } = await import('../services/booking.service');
    const bookingService = new BookingService();
    const tickets = Number(req.body.tickets);
    const booking = await bookingService.bookTickets(req.params['id'] as string, req.user!.userId, tickets);
    res.status(201).json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/events/:id/add-seats
 * Add available seats to an event (Admin only).
 */
router.post('/:id/add-seats', authenticate, requireAdmin, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const seats = Number(req.body.seats);
    const event = await eventService.addSeats(req.params['id'] as string, seats);
    res.json({ success: true, data: event });
  } catch (err) {
    next(err);
  }
});

export default router;
