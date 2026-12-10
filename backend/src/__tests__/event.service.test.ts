/**
 * TDD: Event Service Tests
 * Written BEFORE the implementation.
 * Red → Green → Refactor
 */

import { EventService } from '../services/event.service';

jest.mock('../prisma', () => ({
  prisma: {
    event: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

import { prisma } from '../prisma';

const mockEvent = {
  id: 'event-1',
  code: 'EVT001',
  name: 'Rock Concert',
  venue: 'Madison Square Garden',
  category: 'CONCERT',
  dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
  ticketPrice: 99.99,
  seatsAvailable: 100,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('EventService', () => {
  let eventService: EventService;

  beforeEach(() => {
    eventService = new EventService();
    jest.clearAllMocks();
  });

  // ─── createEvent ─────────────────────────────────────────────────────────────

  describe('createEvent', () => {
    it('creates an event successfully', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.event.create as jest.Mock).mockResolvedValue(mockEvent);

      const result = await eventService.createEvent({
        code: 'EVT001',
        name: 'Rock Concert',
        venue: 'Madison Square Garden',
        category: 'CONCERT',
        dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        ticketPrice: 99.99,
        seatsAvailable: 100,
      });

      expect(result).toEqual(mockEvent);
      expect(prisma.event.create).toHaveBeenCalledTimes(1);
    });

    it('throws ConflictError when event code already exists', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(mockEvent);

      await expect(
        eventService.createEvent({
          code: 'EVT001',
          name: 'Another Event',
          venue: 'Some Place',
          category: 'CONCERT',
          dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          ticketPrice: 50,
          seatsAvailable: 50,
        })
      ).rejects.toMatchObject({ statusCode: 409 });
    });

    it('throws BadRequestError when seatsAvailable is negative', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        eventService.createEvent({
          code: 'EVT002',
          name: 'Concert',
          venue: 'Hall',
          category: 'CONCERT',
          dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          ticketPrice: 50,
          seatsAvailable: -1,
        })
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('throws BadRequestError when ticketPrice is negative', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        eventService.createEvent({
          code: 'EVT002',
          name: 'Concert',
          venue: 'Hall',
          category: 'CONCERT',
          dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          ticketPrice: -10,
          seatsAvailable: 50,
        })
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('throws BadRequestError for an invalid category', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        eventService.createEvent({
          code: 'EVT002',
          name: 'Concert',
          venue: 'Hall',
          category: 'INVALID_CATEGORY',
          dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          ticketPrice: 50,
          seatsAvailable: 50,
        })
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });

  // ─── updateEvent ─────────────────────────────────────────────────────────────

  describe('updateEvent', () => {
    it('updates an event successfully', async () => {
      (prisma.event.findUnique as jest.Mock)
        .mockResolvedValueOnce(mockEvent)   // findById check
        .mockResolvedValueOnce(null);        // code uniqueness check
      (prisma.event.update as jest.Mock).mockResolvedValue({ ...mockEvent, name: 'Updated Name' });

      const result = await eventService.updateEvent('event-1', { name: 'Updated Name' });
      expect(result.name).toBe('Updated Name');
    });

    it('throws NotFoundError when event does not exist', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        eventService.updateEvent('nonexistent-id', { name: 'New Name' })
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('throws ConflictError when updating to a code that already exists on another event', async () => {
      const otherEvent = { ...mockEvent, id: 'event-2', code: 'EVT002' };
      (prisma.event.findUnique as jest.Mock)
        .mockResolvedValueOnce(mockEvent)   // existing event found
        .mockResolvedValueOnce(otherEvent);  // code conflict found

      await expect(
        eventService.updateEvent('event-1', { code: 'EVT002' })
      ).rejects.toMatchObject({ statusCode: 409 });
    });
  });

  // ─── deleteEvent ─────────────────────────────────────────────────────────────

  describe('deleteEvent', () => {
    it('deletes an event successfully', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(mockEvent);
      (prisma.event.delete as jest.Mock).mockResolvedValue(mockEvent);

      await expect(eventService.deleteEvent('event-1')).resolves.not.toThrow();
      expect(prisma.event.delete).toHaveBeenCalledWith({ where: { id: 'event-1' } });
    });

    it('throws NotFoundError when event does not exist', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(eventService.deleteEvent('nonexistent-id')).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });

  // ─── listEvents ──────────────────────────────────────────────────────────────

  describe('listEvents', () => {
    it('returns upcoming events', async () => {
      (prisma.event.findMany as jest.Mock).mockResolvedValue([mockEvent]);

      const result = await eventService.listEvents();
      expect(result).toHaveLength(1);
      expect(result[0].code).toBe('EVT001');
    });
  });

  // ─── searchEvents ────────────────────────────────────────────────────────────

  describe('searchEvents', () => {
    it('filters by name (case-insensitive)', async () => {
      (prisma.event.findMany as jest.Mock).mockResolvedValue([mockEvent]);

      const result = await eventService.searchEvents({ name: 'rock' });
      expect(prisma.event.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            name: expect.objectContaining({ contains: 'rock' }),
          }),
        })
      );
      expect(result).toHaveLength(1);
    });

    it('filters by category', async () => {
      (prisma.event.findMany as jest.Mock).mockResolvedValue([mockEvent]);

      await eventService.searchEvents({ category: 'CONCERT' });
      expect(prisma.event.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ category: 'CONCERT' }),
        })
      );
    });

    it('filters by price range', async () => {
      (prisma.event.findMany as jest.Mock).mockResolvedValue([mockEvent]);

      await eventService.searchEvents({ priceMin: '50', priceMax: '150' });
      expect(prisma.event.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            ticketPrice: { gte: 50, lte: 150 },
          }),
        })
      );
    });

    it('filters by date range', async () => {
      (prisma.event.findMany as jest.Mock).mockResolvedValue([mockEvent]);
      const dateFrom = '2027-01-01';
      const dateTo = '2027-12-31';

      await eventService.searchEvents({ dateFrom, dateTo });
      expect(prisma.event.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            dateTime: { gte: new Date(dateFrom), lte: new Date(dateTo) },
          }),
        })
      );
    });
  });

  // ─── addSeats ────────────────────────────────────────────────────────────────

  describe('addSeats', () => {
    it('increases seatsAvailable by the given amount', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(mockEvent);
      (prisma.event.update as jest.Mock).mockResolvedValue({
        ...mockEvent,
        seatsAvailable: 150,
      });

      const result = await eventService.addSeats('event-1', 50);
      expect(result.seatsAvailable).toBe(150);
      expect(prisma.event.update).toHaveBeenCalledWith({
        where: { id: 'event-1' },
        data: { seatsAvailable: 150 },
      });
    });

    it('throws BadRequestError when seats to add is not a positive integer', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(mockEvent);

      await expect(eventService.addSeats('event-1', 0)).rejects.toMatchObject({ statusCode: 400 });
      await expect(eventService.addSeats('event-1', -5)).rejects.toMatchObject({ statusCode: 400 });
      await expect(eventService.addSeats('event-1', 1.5)).rejects.toMatchObject({ statusCode: 400 });
    });

    it('throws NotFoundError when event does not exist', async () => {
      (prisma.event.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(eventService.addSeats('nonexistent-id', 10)).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });
});
