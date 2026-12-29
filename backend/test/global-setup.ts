import { execFileSync } from 'node:child_process';
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { resetDatabase } from './reset-database.js';

const TEST_DATABASE = 'hackfusion_test';

const connect = (connectionString: string) =>
  new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

/** Runs the e2e tests against a separate database, created and migrated on demand. */
export default async function setup() {
  const url = new URL(
    process.env.DATABASE_URL ??
      'postgresql://postgres:postgres@localhost:5432/hackfusion',
  );
  const admin = connect(url.href);
  try {
    const existing =
      await admin.$queryRaw`SELECT 1 FROM pg_database WHERE datname = ${TEST_DATABASE}`;
    if ((existing as unknown[]).length === 0) {
      await admin.$executeRawUnsafe(`CREATE DATABASE "${TEST_DATABASE}"`);
    }
  } finally {
    await admin.$disconnect();
  }

  url.pathname = `/${TEST_DATABASE}`;
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: url.href,
    FRONTEND_URL: 'http://localhost:3000',
    AUTH_SECRET: 'test-secret-test-secret-test-secret',
    OTP_ALLOWED_PREFIXES: '+91',
    SMS_DRIVER: 'mock',
    EMAIL_DRIVER: 'mock',
    DEMO_CLOCK: 'true',
  });
  execFileSync('bunx', ['prisma', 'migrate', 'deploy'], {
    shell: process.platform === 'win32',
    stdio: 'pipe',
  });

  const test = connect(url.href);
  try {
    await resetDatabase(test);
  } finally {
    await test.$disconnect();
  }
}
