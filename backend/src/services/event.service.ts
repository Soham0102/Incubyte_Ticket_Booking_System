import { Category } from '@prisma/client';
import { prisma } from '../prisma';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';
import { CreateEventInput, UpdateEventInput, EventSearchQuery } from '../types';

const VALID_CATEGORIES = Object.values(Category);

export class EventService {
  async createEvent(input: CreateEventInput) {
    const { code, name, venue, category, dateTime, ticketPrice, seatsAvailable } = input;

    // Validate category
    if (!VALID_CATEGORIES.includes(category as Category)) {
      throw new BadRequestError(
        `Invalid category. Must be one of: ${VALID_CATEGORIES.join(', ')}`
      );
    }

    // Validate numeric fields
    if (ticketPrice < 0) {
      throw new BadRequestError('Ticket price must be non-negative');
    }
    if (seatsAvailable < 0) {
      throw new BadRequestError('Seats available must be non-negative');
    }

    // Enforce unique code
    const existing = await prisma.event.findUnique({ where: { code } });
    if (existing) {
      throw new ConflictError(`Event code "${code}" is already in use`);
    }

    return prisma.event.create({
      data: {
        code,
        name,
        venue,
        category: category as Category,
        dateTime: new Date(dateTime),
        ticketPrice,
        seatsAvailable,
      },
    });
  }

  async updateEvent(id: string, input: UpdateEventInput) {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    // If the code is being changed, ensure uniqueness
    if (input.code && input.code !== event.code) {
      const conflict = await prisma.event.findUnique({ where: { code: input.code } });
      if (conflict) {
        throw new ConflictError(`Event code "${input.code}" is already in use`);
      }
    }

    // Validate category if provided
    if (input.category && !VALID_CATEGORIES.includes(input.category as Category)) {
      throw new BadRequestError(
        `Invalid category. Must be one of: ${VALID_CATEGORIES.join(', ')}`
      );
    }

    if (input.ticketPrice !== undefined && input.ticketPrice < 0) {
      throw new BadRequestError('Ticket price must be non-negative');
    }
    if (input.seatsAvailable !== undefined && input.seatsAvailable < 0) {
      throw new BadRequestError('Seats available must be non-negative');
    }

    return prisma.event.update({
      where: { id },
      data: {
        ...(input.code && { code: input.code }),
        ...(input.name && { name: input.name }),
        ...(input.venue && { venue: input.venue }),
        ...(input.category && { category: input.category as Category }),
        ...(input.dateTime && { dateTime: new Date(input.dateTime) }),
        ...(input.ticketPrice !== undefined && { ticketPrice: input.ticketPrice }),
        ...(input.seatsAvailable !== undefined && { seatsAvailable: input.seatsAvailable }),
      },
    });
  }

  async deleteEvent(id: string) {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    await prisma.event.delete({ where: { id } });
  }

  async listEvents() {
    return prisma.event.findMany({
      where: {
        dateTime: { gte: new Date() },
      },
      orderBy: { dateTime: 'asc' },
    });
  }

  async searchEvents(query: EventSearchQuery) {
    const where: Record<string, unknown> = {
      dateTime: { gte: new Date() },
    };

    if (query.name) {
      where['name'] = { contains: query.name, mode: 'insensitive' };
    }
    if (query.venue) {
      where['venue'] = { contains: query.venue, mode: 'insensitive' };
    }
    if (query.category) {
      where['category'] = query.category;
    }

    // Date range
    if (query.dateFrom || query.dateTo) {
      where['dateTime'] = {
        ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
        ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
      };
    }

    // Price range
    if (query.priceMin !== undefined || query.priceMax !== undefined) {
      where['ticketPrice'] = {
        ...(query.priceMin !== undefined ? { gte: parseFloat(query.priceMin) } : {}),
        ...(query.priceMax !== undefined ? { lte: parseFloat(query.priceMax) } : {}),
      };
    }

    return prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });
  }

  async addSeats(id: string, seats: number) {
    // Validate seats
    if (!Number.isInteger(seats) || seats <= 0) {
      throw new BadRequestError('Seats to add must be a positive whole number');
    }

    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    return prisma.event.update({
      where: { id },
      data: { seatsAvailable: event.seatsAvailable + seats },
    });
  }

  async getEventById(id: string) {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }
}
