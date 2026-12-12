/**
 * Seeds the database with sample events.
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
    name: 'Summer Rock Festival',
    venue: 'MMRDA Grounds, Mumbai',
    category: 'CONCERT',
    dateTime: days(30),
    ticketPrice: 2999,
    seatsAvailable: 500,
  },
  {
    code: 'CONF2027',
    name: 'Tech Innovation Summit',
    venue: 'Bangalore International Exhibition Centre',
    category: 'CONFERENCE',
    dateTime: days(45),
    ticketPrice: 4999,
    seatsAvailable: 200,
  },
  {
    code: 'IPL2027',
    name: 'IPL Final 2027',
    venue: 'Narendra Modi Stadium, Ahmedabad',
    category: 'SPORTS',
    dateTime: days(15),
    ticketPrice: 3500,
    seatsAvailable: 100,
  },
  {
    code: 'PLAY2027',
    name: 'Hamlet — National School of Drama',
    venue: 'Kamani Auditorium, New Delhi',
    category: 'THEATRE',
    dateTime: days(60),
    ticketPrice: 999,
    seatsAvailable: 300,
  },
  {
    code: 'JAZZ2027',
    name: 'Jazz & Blues Night',
    venue: 'Blue Frog, Mumbai',
    category: 'CONCERT',
    dateTime: days(20),
    ticketPrice: 1500,
    seatsAvailable: 150,
  },
];

async function main() {
  console.log('Seeding events...');
  for (const event of events) {
    await prisma.event.upsert({
      where: { code: event.code },
      update: {},
      create: event,
    });
    console.log(`  ✅  ${event.name}`);
  }
  console.log('\nDone! Open http://localhost:5173 to see the events.');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
