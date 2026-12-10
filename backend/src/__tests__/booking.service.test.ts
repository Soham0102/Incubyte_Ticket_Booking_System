/**
 * TDD: Booking Service Tests
 * Written BEFORE the implementation.
 * Red → Green → Refactor
 */

import { BookingService } from '../services/booking.service';

jest.mock('../prisma', () => ({
  prisma: {
    event: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    booking: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

import { prisma } from '../prisma';

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);

const mockEvent = {
  id: 'event-1',
  code: 'EVT001',
  name: 'Rock Concert',
  venue: 'Madison Square Garden',
  category: 'CONCERT',
  dateTime: futureDate,
  ticketPrice: 99.99,
  seatsAvailable: 100,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockBooking = {
  id: 'booking-1',
  userId: 'user-1',
  eventId: 'event-1',
  tickets: 2,
  totalPrice: 199.98,
  status: 'CONFIRMED',
  bookedAt: new Date(),
  updatedAt: new Date(),
  event: mockEvent,
};

describe('BookingService', () => {
  let bookingService: BookingService;

  beforeEach(() => {
    bookingService = new BookingService();
    jest.clearAllMocks();
  });

  // ─── bookTickets ─────────────────────────────────────────────────────────────

  describe('bookTickets', () => {
    it('creates a booking and decrements seats', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(mockEvent);
      (prisma.$transaction as jest.Mock).mockImplementation(async (fn: (tx: typeof prisma) => Promise<unknown>) => {
        const mockTx = {
          event: { update: jest.fn().mockResolvedValue({ ...mockEvent, seatsAvailable: 98 }) },
          booking: { create: jest.fn().mockResolvedValue(mockBooking) },
        };
        return fn(mockTx as unknown as typeof prisma);
      });

      const result = await bookingService.bookTickets('event-1', 'user-1', 2);

      expect(result).toHaveProperty('id');
      expect(result.tickets).toBe(2);
      expect(result.totalPrice).toBe(199.98);
    });

    it('throws NotFoundError when event does not exist', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        bookingService.bookTickets('nonexistent', 'user-1', 2)
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('throws BadRequestError when tickets count is 0', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(mockEvent);

      await expect(
        bookingService.bookTickets('event-1', 'user-1', 0)
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('throws BadRequestError when tickets count is negative', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(mockEvent);

      await expect(
        bookingService.bookTickets('event-1', 'user-1', -1)
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('throws BadRequestError when tickets count is not a whole number', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(mockEvent);

      await expect(
        bookingService.bookTickets('event-1', 'user-1', 1.5)
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('throws BadRequestError when requested tickets exceed available seats', async () => {
      const soldOutEvent = { ...mockEvent, seatsAvailable: 1 };
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(soldOutEvent);

      await expect(
        bookingService.bookTickets('event-1', 'user-1', 5)
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('throws BadRequestError when event is sold out', async () => {
      const soldOutEvent = { ...mockEvent, seatsAvailable: 0 };
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(soldOutEvent);

      await expect(
        bookingService.bookTickets('event-1', 'user-1', 1)
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('throws BadRequestError when event has already started', async () => {
      const pastEvent = { ...mockEvent, dateTime: pastDate };
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(pastEvent);

      await expect(
        bookingService.bookTickets('event-1', 'user-1', 2)
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('calculates totalPrice as ticketPrice × tickets', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue({ ...mockEvent, ticketPrice: 50 });

      let capturedCreate: { data: { totalPrice: number } } | undefined;
      (prisma.$transaction as jest.Mock).mockImplementation(async (fn: (tx: typeof prisma) => Promise<unknown>) => {
        const mockTx = {
          event: { update: jest.fn().mockResolvedValue({ ...mockEvent, seatsAvailable: 97 }) },
          booking: {
            create: jest.fn().mockImplementation((args: { data: { totalPrice: number } }) => {
              capturedCreate = args;
              return Promise.resolve({ ...mockBooking, totalPrice: args.data.totalPrice });
            }),
          },
        };
        return fn(mockTx as unknown as typeof prisma);
      });

      const result = await bookingService.bookTickets('event-1', 'user-1', 3);
      expect(result.totalPrice).toBe(150);
    });
  });

  // ─── getUserBookings ─────────────────────────────────────────────────────────

  describe('getUserBookings', () => {
    it('returns all bookings for a user', async () => {
      (prisma.booking.findMany as jest.Mock).mockResolvedValue([mockBooking]);

      const result = await bookingService.getUserBookings('user-1');
      expect(result).toHaveLength(1);
      expect(result[0].userId).toBe('user-1');
    });
  });

  // ─── cancelBooking ───────────────────────────────────────────────────────────

  describe('cancelBooking', () => {
    it('cancels a booking and returns seats', async () => {
      (prisma.booking.findUnique as jest.Mock).mockResolvedValue({
        ...mockBooking,
        event: mockEvent,
      });
      (prisma.$transaction as jest.Mock).mockImplementation(async (fn: (tx: typeof prisma) => Promise<unknown>) => {
        const mockTx = {
          booking: {
            update: jest.fn().mockResolvedValue({ ...mockBooking, status: 'CANCELLED' }),
          },
          event: {
            update: jest.fn().mockResolvedValue({ ...mockEvent, seatsAvailable: 102 }),
          },
        };
        return fn(mockTx as unknown as typeof prisma);
      });

      const result = await bookingService.cancelBooking('booking-1', 'user-1');
      expect(result.status).toBe('CANCELLED');
    });

    it('throws NotFoundError when booking does not exist', async () => {
      (prisma.booking.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        bookingService.cancelBooking('nonexistent', 'user-1')
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('throws ForbiddenError when a different user tries to cancel', async () => {
      (prisma.booking.findUnique as jest.Mock).mockResolvedValue({
        ...mockBooking,
        userId: 'user-1',
        event: mockEvent,
      });

      await expect(
        bookingService.cancelBooking('booking-1', 'user-2')
      ).rejects.toMatchObject({ statusCode: 403 });
    });

    it('throws BadRequestError when booking is already cancelled', async () => {
      (prisma.booking.findUnique as jest.Mock).mockResolvedValue({
        ...mockBooking,
        status: 'CANCELLED',
        event: mockEvent,
      });

      await expect(
        bookingService.cancelBooking('booking-1', 'user-1')
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('throws BadRequestError when event has already started', async () => {
      (prisma.booking.findUnique as jest.Mock).mockResolvedValue({
        ...mockBooking,
        event: { ...mockEvent, dateTime: pastDate },
      });

      await expect(
        bookingService.cancelBooking('booking-1', 'user-1')
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });
});
