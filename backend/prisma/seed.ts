import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { emailSchema, passwordSchema } from '@hackfusion/shared';
import { PrismaPg } from '@prisma/adapter-pg';
import { parse } from 'csv-parse/sync';
import { z } from 'zod';
import { CryptoService } from '../src/common/crypto.service.js';
import { parseEnv } from '../src/config/env.js';
import { DEFAULT_CONFIDENCE_THRESHOLD } from '../src/constants/policy.js';
import { PrismaClient } from '../src/generated/prisma/client.js';

// Safe to repeat: rows that already exist are left alone, so admin edits survive a reseed.

const text = z.string().min(1);
const optionalText = z.string().transform((value) => value || null);
const bool = z.enum(['True', 'False']).transform((value) => value === 'True');
const days = z.coerce.number().int().positive();
const day = z.iso.date().transform((value) => new Date(value));
const priority = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

const departmentRow = z.object({
  department_id: text,
  department_name: text,
  service_scope: text,
  jurisdiction_type: text,
  // "All 16 sample talukas: Nanded; Ardhapur; ..."
  jurisdiction_mapping: text.transform((value) =>
    value
      .slice(value.indexOf(':') + 1)
      .split(';')
      .map((taluka) => taluka.trim()),
  ),
  contact_email_demo: optionalText,
  contact_channel: optionalText,
  mock_webhook_id: optionalText,
});

const categoryRow = z
  .object({
    category_id: text,
    category: text,
    subcategory: text,
    responsible_department_id: text,
    default_assignee: text,
    sla_days: days,
    sensitive: bool,
    identity_hiding: bool,
    default_priority: priority,
    auto_resolution_allowed: bool,
  })
  .refine(
    (row) => !(row.sensitive && row.auto_resolution_allowed),
    'A sensitive category must not allow automatic resolution',
  );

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
  const departments = load('department_directory', departmentRow);
  const categories = load('grievance_category_master', categoryRow);
  const history = load('mock_grievance_history', historyRow);

  // Foreign keys reject a broken join, and the transaction keeps a failed import from half-loading.
  const [d, c, h] = await prisma.$transaction([
    prisma.department.createMany({
      skipDuplicates: true,
      data: departments.map((row) => ({
        id: row.department_id,
        name: row.department_name,
        serviceScope: row.service_scope,
        jurisdictionType: row.jurisdiction_type,
        jurisdictionMapping: row.jurisdiction_mapping,
        contactEmailDemo: row.contact_email_demo,
        contactChannel: row.contact_channel,
        mockWebhookId: row.mock_webhook_id,
      })),
    }),
    prisma.grievanceCategory.createMany({
      skipDuplicates: true,
      data: categories.map((row) => ({
        id: row.category_id,
        category: row.category,
        subcategory: row.subcategory,
        responsibleDepartmentId: row.responsible_department_id,
        defaultAssignee: row.default_assignee,
        slaDays: row.sla_days,
        sensitive: row.sensitive,
        identityHiding: row.identity_hiding,
        defaultPriority: row.default_priority,
        autoResolutionAllowed: row.auto_resolution_allowed,
        confidenceThreshold: row.auto_resolution_allowed
          ? DEFAULT_CONFIDENCE_THRESHOLD
          : null,
      })),
    }),
    prisma.historicalGrievance.createMany({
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
    }),
  ]);
  console.log(
    `Added ${d.count} departments, ${c.count} categories, ${h.count} historical cases.`,
  );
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
