import { Router, Response, NextFunction } from 'express';
import { BookingService } from '../services/booking.service';
import { authenticate } from '../middleware/auth';
import { AuthRequest } from '../types';

const router = Router();
const bookingService = new BookingService();

/**
 * GET /api/bookings/me
 * View the logged-in user's bookings.
 */
router.get('/me', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const bookings = await bookingService.getUserBookings(req.user!.userId);
    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/bookings/:id/cancel
 * Cancel a booking (only the booking owner, before event starts).
 */
router.post('/:id/cancel', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const booking = await bookingService.cancelBooking(req.params['id'] as string, req.user!.userId);
    res.json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
});

export default router;
