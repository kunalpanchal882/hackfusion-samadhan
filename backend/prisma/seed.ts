import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { emailSchema, passwordSchema } from '@hackfusion/shared';
import { PrismaPg } from '@prisma/adapter-pg';
import { parse } from 'csv-parse/sync';
import { z } from 'zod';
import { ClockService } from '../src/modules/clock/services/clock.service.js';
import { CryptoService } from '../src/common/crypto.service.js';
import { parseEnv } from '../src/config/env.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PolicyImportService } from '../src/modules/policy/services/policy-import.service.js';
import { PolicyRolloutService } from '../src/modules/policy/services/policy-rollout.service.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

// Safe to repeat: rows that already exist are left alone, so admin edits survive a reseed.

const text = z.string().min(1);
const optionalText = z.string().transform((value) => value || null);
const bool = z.enum(['True', 'False']).transform((value) => value === 'True');
const days = z.coerce.number().int().positive();
const day = z.iso.date().transform((value) => new Date(value));

const historyRow = z.object({
  grievance_id: text,
  complaint_text: text,
  category_id: text,
  category: text,
  subcategory: text,
  department_id: text,
  broad_location_taluka: text,
  broad_location_locality: optionalText,
  submission_date: day,
  resolution_date: z.union([z.literal('').transform(() => null), day]),
  status: text,
  resolution_text: optionalText,
  citizen_feedback: optionalText,
  priority: text,
  sla_days: days,
  sensitive: bool,
  identity_hiding: bool,
  resolution_actor: optionalText,
  ai_auto_closed: bool,
});

function load<T extends z.ZodType>(name: string, row: T): z.output<T>[] {
  const file = join(import.meta.dirname, 'data', `${name}.csv`);
  const records: unknown = parse(readFileSync(file), {
    bom: true,
    columns: true,
    skip_empty_lines: true,
  });
  const result = z.array(row).safeParse(records);
  if (!result.success) {
    throw new Error(`${name}.csv is invalid\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

const env = parseEnv(process.env);
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
});

async function seedDatasets() {
  // V1 is the supplied starting policy. Admins apply V2 onwards while the app runs.
  if (await prisma.policyVersion.findFirst()) {
    console.log('A policy is already active. Policies were left alone.');
  } else {
    const file = (name: string) =>
      readFileSync(join(import.meta.dirname, 'data', name), 'utf8');
    const service = prisma as PrismaService;
    const clock = new ClockService(service, env);
    const rollout = new PolicyRolloutService(clock);
    await new PolicyImportService(service, clock, rollout).import(
      'V1',
      {
        'department_directory.csv': file('department_directory.csv'),
        'grievance_category_master.csv': file('grievance_category_master.csv'),
      },
      null,
    );
    console.log('Activated policy V1.');
  }

  const history = load('mock_grievance_history', historyRow);

  const added = await prisma.historicalGrievance.createMany({
    skipDuplicates: true,
    data: history.map((row) => ({
      id: row.grievance_id,
      complaintText: row.complaint_text,
      categoryId: row.category_id,
      category: row.category,
      subcategory: row.subcategory,
      departmentId: row.department_id,
      taluka: row.broad_location_taluka,
      locality: row.broad_location_locality,
      submittedOn: row.submission_date,
      resolvedOn: row.resolution_date,
      status: row.status,
      resolutionText: row.resolution_text,
      citizenFeedback: row.citizen_feedback,
      priority: row.priority,
      slaDays: row.sla_days,
      sensitive: row.sensitive,
      identityHiding: row.identity_hiding,
      resolutionActor: row.resolution_actor,
      aiAutoClosed: row.ai_auto_closed,
    })),
  });
  console.log(`Added ${added.count} historical cases.`);
}

async function seedAdmin() {
  const { SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = process.env;
  if (!SEED_ADMIN_EMAIL || !SEED_ADMIN_PASSWORD) {
    console.log(
      'No admin added. Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to add one.',
    );
    return;
  }
  const email = emailSchema.parse(SEED_ADMIN_EMAIL);
  if (await prisma.user.findUnique({ where: { email } })) {
    console.log('The admin email already has an account. Nothing changed.');
    return;
  }
  const password = passwordSchema.parse(SEED_ADMIN_PASSWORD);
  await prisma.user.create({
    data: {
      email,
      name: 'Administrator',
      role: 'ADMIN',
      emailVerifiedAt: new Date(),
      passwordHash: await new CryptoService(env).hashPassword(password),
    },
  });
  console.log('Added the first admin.');
}

try {
  await seedDatasets();
  await seedAdmin();
} finally {
  await prisma.$disconnect();
}
