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
    venue: 'Madison Square Garden, New York',
    category: 'CONCERT',
    dateTime: days(30),
    ticketPrice: 149.99,
    seatsAvailable: 500,
  },
  {
    code: 'CONF2027',
    name: 'Tech Innovation Summit',
    venue: 'Moscone Center, San Francisco',
    category: 'CONFERENCE',
    dateTime: days(45),
    ticketPrice: 299,
    seatsAvailable: 200,
  },
  {
    code: 'NBA2027',
    name: 'NBA Finals Game 7',
    venue: 'Staples Center, Los Angeles',
    category: 'SPORTS',
    dateTime: days(15),
    ticketPrice: 399.99,
    seatsAvailable: 100,
  },
  {
    code: 'HAMLET27',
    name: 'Hamlet — National Theatre',
    venue: 'National Theatre, London',
    category: 'THEATRE',
    dateTime: days(60),
    ticketPrice: 89.5,
    seatsAvailable: 300,
  },
  {
    code: 'JAZZ2027',
    name: 'New Orleans Jazz Night',
    venue: 'Preservation Hall, New Orleans',
    category: 'CONCERT',
    dateTime: days(20),
    ticketPrice: 75,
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
