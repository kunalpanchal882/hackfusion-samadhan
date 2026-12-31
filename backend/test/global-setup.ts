import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { resetDatabase } from './reset-database.js';
import { TEST_DATABASE, TEST_WORKERS } from './workers.js';

async function withDatabase(
  url: URL,
  use: (prisma: PrismaClient) => Promise<void>,
) {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url.href }),
  });
  try {
    await use(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

/** Migrates one test database, then copies it so each worker has its own. */
export default async function setup() {
  const main = new URL(
    process.env.DATABASE_URL ??
      'postgresql://postgres:postgres@localhost:5432/hackfusion',
  );
  const template = new URL(main);
  template.pathname = `/${TEST_DATABASE}`;

  await withDatabase(main, async (prisma) => {
    const existing =
      await prisma.$queryRaw`SELECT 1 FROM pg_database WHERE datname = ${TEST_DATABASE}`;
    if ((existing as unknown[]).length === 0) {
      await prisma.$executeRawUnsafe(`CREATE DATABASE "${TEST_DATABASE}"`);
    }
  });
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: template.href,
    FRONTEND_URL: 'http://localhost:3000',
    AUTH_SECRET: 'test-secret-test-secret-test-secret',
    OTP_ALLOWED_PREFIXES: '+91',
    SMS_DRIVER: 'mock',
    EMAIL_DRIVER: 'mock',
    DEMO_CLOCK: 'true',
    VAPI_WEBHOOK_SECRET: 'test-vapi-secret-with-32-characters',
    // The only voice whose sound passes our server.
    PHONE_VOICE_SOURCE: 'sarvam',
    STORAGE_DRIVER: 'local',
    UPLOAD_DIR: join(tmpdir(), 'samadhan-test-uploads'),
  });
  execFileSync('bunx prisma migrate deploy', { shell: true, stdio: 'pipe' });
  await withDatabase(template, resetDatabase);

  await withDatabase(main, async (prisma) => {
    for (let worker = 1; worker <= TEST_WORKERS; worker++) {
      const name = `${TEST_DATABASE}_${worker}`;
      await prisma.$executeRawUnsafe(
        `DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`,
      );
      await prisma.$executeRawUnsafe(
        `CREATE DATABASE "${name}" TEMPLATE "${TEST_DATABASE}"`,
      );
    }
  });
}
