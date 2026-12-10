/**
 * TDD: Event Routes Integration Tests
 * Tests HTTP layer: auth guards, status codes, response shapes.
 */

// Mock Prisma before app imports it
jest.mock('../prisma', () => ({
  prisma: {},
}));

jest.mock('../services/event.service', () => {
  return {
    EventService: jest.fn().mockImplementation(() => ({
      listEvents: jest.fn().mockResolvedValue([{
        id: 'event-1', code: 'EVT001', name: 'Rock Concert',
        venue: 'Madison Square Garden', category: 'CONCERT',
        dateTime: new Date(Date.now() + 7 * 86400000).toISOString(),
        ticketPrice: 99.99, seatsAvailable: 100,
      }]),
      searchEvents: jest.fn().mockResolvedValue([{
        id: 'event-1', code: 'EVT001', name: 'Rock Concert',
        venue: 'Madison Square Garden', category: 'CONCERT',
        dateTime: new Date(Date.now() + 7 * 86400000).toISOString(),
        ticketPrice: 99.99, seatsAvailable: 100,
      }]),
      createEvent: jest.fn().mockResolvedValue({
        id: 'event-1', code: 'EVT001', name: 'Rock Concert',
        venue: 'MSG', category: 'CONCERT',
        dateTime: new Date(Date.now() + 7 * 86400000).toISOString(),
        ticketPrice: 99.99, seatsAvailable: 100,
      }),
      updateEvent: jest.fn().mockResolvedValue({
        id: 'event-1', code: 'EVT001', name: 'Updated',
        venue: 'MSG', category: 'CONCERT',
        dateTime: new Date(Date.now() + 7 * 86400000).toISOString(),
        ticketPrice: 99.99, seatsAvailable: 100,
      }),
      deleteEvent: jest.fn().mockResolvedValue(undefined),
      addSeats: jest.fn().mockResolvedValue({
        id: 'event-1', code: 'EVT001', name: 'Rock Concert',
        venue: 'MSG', category: 'CONCERT',
        dateTime: new Date(Date.now() + 7 * 86400000).toISOString(),
        ticketPrice: 99.99, seatsAvailable: 150,
      }),
    })),
  };
});

jest.mock('../services/booking.service', () => {
  return {
    BookingService: jest.fn().mockImplementation(() => ({
      bookTickets: jest.fn().mockResolvedValue({
        id: 'booking-1', userId: 'user-1', eventId: 'event-1',
        tickets: 2, totalPrice: 199.98, status: 'CONFIRMED',
        bookedAt: new Date().toISOString(),
      }),
    })),
  };
});

import request from 'supertest';
import app from '../app';
import { signToken } from '../utils/jwt';

// Token fixtures
const userToken = signToken({ userId: 'user-1', email: 'user@example.com', role: 'USER' });
const adminToken = signToken({ userId: 'admin-1', email: 'admin@example.com', role: 'ADMIN' });

describe('Event Routes', () => {
  describe('GET /api/events', () => {
    it('returns a list of events without authentication', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('GET /api/events/search', () => {
    it('returns filtered events', async () => {
      const res = await request(app).get('/api/events/search?name=rock');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('POST /api/events', () => {
    it('returns 401 without a token', async () => {
      const res = await request(app).post('/api/events').send({});
      expect(res.status).toBe(401);
    });

    it('returns 403 when a regular user tries to create an event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ code: 'EVT001', name: 'Concert', venue: 'Hall', category: 'CONCERT',
                dateTime: new Date(Date.now() + 86400000).toISOString(),
                ticketPrice: 50, seatsAvailable: 100 });
      expect(res.status).toBe(403);
    });

    it('returns 201 when admin creates an event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ code: 'EVT001', name: 'Rock Concert', venue: 'MSG', category: 'CONCERT',
                dateTime: new Date(Date.now() + 86400000).toISOString(),
                ticketPrice: 99.99, seatsAvailable: 100 });
      expect(res.status).toBe(201);
      expect(res.body.data.code).toBe('EVT001');
    });
  });

  describe('PUT /api/events/:id', () => {
    it('returns 403 for non-admin users', async () => {
      const res = await request(app)
        .put('/api/events/event-1')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Updated' });
      expect(res.status).toBe(403);
    });

    it('returns 200 for admin', async () => {
      const res = await request(app)
        .put('/api/events/event-1')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated' });
      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Updated');
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('returns 403 for non-admin users', async () => {
      const res = await request(app)
        .delete('/api/events/event-1')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(403);
    });

    it('returns 200 for admin', async () => {
      const res = await request(app)
        .delete('/api/events/event-1')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
    });
  });

  describe('POST /api/events/:id/book', () => {
    it('returns 401 without a token', async () => {
      const res = await request(app).post('/api/events/event-1/book').send({ tickets: 2 });
      expect(res.status).toBe(401);
    });

    it('returns 201 with valid token and ticket count', async () => {
      const res = await request(app)
        .post('/api/events/event-1/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      expect(res.status).toBe(201);
      expect(res.body.data.tickets).toBe(2);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('returns 403 for regular users', async () => {
      const res = await request(app)
        .post('/api/events/event-1/add-seats')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(res.status).toBe(403);
    });

    it('returns 200 for admin', async () => {
      const res = await request(app)
        .post('/api/events/event-1/add-seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(res.status).toBe(200);
      expect(res.body.data.seatsAvailable).toBe(150);
    });
  });
});
