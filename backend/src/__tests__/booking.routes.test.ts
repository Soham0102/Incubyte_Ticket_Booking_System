/**
 * TDD: Booking Routes Integration Tests
 */

// Mock Prisma before app imports it
jest.mock('../prisma', () => ({
  prisma: {},
}));

jest.mock('../services/booking.service', () => {
  return {
    BookingService: jest.fn().mockImplementation(() => ({
      getUserBookings: jest.fn().mockResolvedValue([{
        id: 'booking-1', userId: 'user-1', eventId: 'event-1',
        tickets: 2, totalPrice: 199.98, status: 'CONFIRMED',
        bookedAt: new Date().toISOString(),
        event: {
          id: 'event-1', name: 'Rock Concert',
          dateTime: new Date(Date.now() + 7 * 86400000).toISOString(),
        },
      }]),
      cancelBooking: jest.fn().mockResolvedValue({
        id: 'booking-1', userId: 'user-1', eventId: 'event-1',
        tickets: 2, totalPrice: 199.98, status: 'CANCELLED',
        bookedAt: new Date().toISOString(),
      }),
    })),
  };
});

import request from 'supertest';
import app from '../app';
import { signToken } from '../utils/jwt';

const userToken = signToken({ userId: 'user-1', email: 'user@example.com', role: 'USER' });

describe('Booking Routes', () => {
  describe('GET /api/bookings/me', () => {
    it('returns 401 without token', async () => {
      const res = await request(app).get('/api/bookings/me');
      expect(res.status).toBe(401);
    });

    it('returns bookings for authenticated user', async () => {
      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data[0].userId).toBe('user-1');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('returns 401 without token', async () => {
      const res = await request(app).post('/api/bookings/booking-1/cancel');
      expect(res.status).toBe(401);
    });

    it('cancels booking for authenticated owner', async () => {
      const res = await request(app)
        .post('/api/bookings/booking-1/cancel')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('CANCELLED');
    });
  });
});
