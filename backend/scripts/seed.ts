/**
 * Seeds the database with sample events — all Pune venues.
 * Usage: npx ts-node scripts/seed.ts
 */

import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '@prisma/client';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const dbPath = (process.env.DATABASE_URL ?? 'file:./prisma/dev.db')
  .replace(/^file:/, '');
const adapter = new PrismaBetterSqlite3({ url: path.resolve(dbPath) });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const prisma = new PrismaClient({ adapter } as any);

const now = new Date();
const days = (n: number) => new Date(now.getTime() + n * 86_400_000);

const events = [
  {
    code: 'ROCK2027',
    name: 'Pune Summer Rock Festival',
    venue: 'Shree Shiv Chhatrapati Sports Complex, Balewadi, Pune',
    category: 'CONCERT',
    dateTime: days(30),
    ticketPrice: 2999,
    seatsAvailable: 500,
  },
  {
    code: 'CONF2027',
    name: 'Tech Innovation Summit Pune',
    venue: 'Pune International Exhibition & Convention Centre, Moshi, Pune',
    category: 'CONFERENCE',
    dateTime: days(45),
    ticketPrice: 4999,
    seatsAvailable: 200,
  },
  {
    code: 'CRICKET27',
    name: 'Maharashtra Cricket T20 Cup',
    venue: 'Maharashtra Cricket Association Stadium, Gahunje, Pune',
    category: 'SPORTS',
    dateTime: days(15),
    ticketPrice: 1500,
    seatsAvailable: 300,
  },
  {
    code: 'THEATRE27',
    name: 'Natya Rang — Marathi Theatre Night',
    venue: 'Bal Gandharva Rang Mandir, Pune',
    category: 'THEATRE',
    dateTime: days(60),
    ticketPrice: 499,
    seatsAvailable: 250,
  },
  {
    code: 'JAZZ2027',
    name: 'Koregaon Jazz & Blues Night',
    venue: 'Hard Rock Cafe, Koregaon Park, Pune',
    category: 'CONCERT',
    dateTime: days(20),
    ticketPrice: 999,
    seatsAvailable: 150,
  },
  {
    code: 'STARTUP27',
    name: 'Pune Startup Conclave 2027',
    venue: 'Symbiosis Institute of Technology Auditorium, Lavale, Pune',
    category: 'CONFERENCE',
    dateTime: days(10),
    ticketPrice: 799,
    seatsAvailable: 400,
  },
];

async function main() {
  console.log('Seeding Pune events...');
  for (const event of events) {
    await prisma.event.upsert({
      where: { code: event.code },
      update: {
        name: event.name,
        venue: event.venue,
        category: event.category,
        dateTime: event.dateTime,
        ticketPrice: event.ticketPrice,
        seatsAvailable: event.seatsAvailable,
      },
      create: event,
    });
    console.log(`  ✅  ${event.name} — ${event.venue}`);
  }
  console.log('\nDone! Open http://localhost:5173 to see the events.');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
