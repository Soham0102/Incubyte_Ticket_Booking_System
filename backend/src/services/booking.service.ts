import { PrismaClient } from '@prisma/client';
import { prisma } from '../prisma';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../utils/errors';

type TransactionClient = Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>;

export class BookingService {
  async bookTickets(eventId: string, userId: string, tickets: number) {
    // Validate tickets count: must be a positive whole number
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new BadRequestError('Number of tickets must be a whole number of at least 1');
    }

    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    // No past events
    if (event.dateTime <= new Date()) {
      throw new BadRequestError('Cannot book tickets for an event that has already started');
    }

    // Check seat availability
    if (tickets > event.seatsAvailable) {
      throw new BadRequestError(
        `Only ${event.seatsAvailable} seat(s) available, but ${tickets} requested`
      );
    }

    const totalPrice = parseFloat((event.ticketPrice * tickets).toFixed(2));

    // Atomically decrement seats and create the booking
    return prisma.$transaction(async (tx: TransactionClient) => {
      await tx.event.update({
        where: { id: eventId },
        data: { seatsAvailable: event.seatsAvailable - tickets },
      });

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: 'CONFIRMED',
        },
      });
    });
  }

  async getUserBookings(userId: string) {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  }

  async cancelBooking(bookingId: string, userId: string) {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    // Only the booking owner can cancel
    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }

    // Cannot cancel an already-cancelled booking
    if (booking.status === 'CANCELLED') {
      throw new BadRequestError('This booking is already cancelled');
    }

    // Cannot cancel after event has started
    if (booking.event.dateTime <= new Date()) {
      throw new BadRequestError('Cannot cancel a booking after the event has started');
    }

    return prisma.$transaction(async (tx: TransactionClient) => {
      const updated = await tx.booking.update({
        where: { id: bookingId },
        data: { status: 'CANCELLED' },
      });

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });

      return updated;
    });
  }
}
