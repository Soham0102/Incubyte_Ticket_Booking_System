/**
 * Usage:
 *   npx ts-node scripts/make-admin.ts your@email.com
 *
 * Promotes the given user to ADMIN role.
 */

import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '@prisma/client';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const email = process.argv[2];
if (!email) {
  console.error('Usage: npx ts-node scripts/make-admin.ts your@email.com');
  process.exit(1);
}

const dbPath = (process.env.DATABASE_URL ?? 'file:./prisma/dev.db')
  .replace(/^file:/, '');
const adapter = new PrismaBetterSqlite3({ url: path.resolve(dbPath) });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const prisma = new PrismaClient({ adapter } as any);

async function main() {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`No user found with email: ${email}`);
    process.exit(1);
  }
  await prisma.user.update({ where: { email }, data: { role: 'ADMIN' } });
  console.log(`✅  ${email} is now ADMIN. Log out and back in.`);
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
