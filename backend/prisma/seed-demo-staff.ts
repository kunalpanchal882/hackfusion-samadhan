import 'dotenv/config';
import { emailSchema, passwordSchema } from '@hackfusion/shared';
import { PrismaPg } from '@prisma/adapter-pg';
import { CryptoService } from '../src/common/crypto.service.js';
import { parseEnv } from '../src/config/env.js';
import { type Prisma, PrismaClient } from '../src/generated/prisma/client.js';

// Demo accounts for every department, all with one password. Never run this on a public server.
// Safe to repeat: existing accounts are left alone, and departments of a newer policy get theirs.

const DOMAIN = 'samadhan.invalid';

const env = parseEnv(process.env);
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
});

/** `demo-water@example.invalid` in the dataset becomes `water`. */
const shortName = (id: string, contact: string | null) =>
  /^demo-([a-z0-9]+)@/.exec(contact ?? '')?.[1] ?? id.toLowerCase();

async function seedDemoStaff(password: string) {
  const departments = await prisma.department.findMany({
    orderBy: { id: 'asc' },
  });
  if (departments.length === 0) {
    throw new Error('There are no departments. Run `bun run db:seed` first.');
  }
  const people: Prisma.UserCreateManyInput[] = [
    {
      email: `senior@${DOMAIN}`,
      name: 'Senior Officer',
      role: 'SENIOR_OFFICER',
    },
    ...departments.flatMap(({ id, name, contactEmailDemo }) => {
      const short = shortName(id, contactEmailDemo);
      return [
        {
          email: `officer.${short}@${DOMAIN}`,
          name: `Officer, ${name}`,
          role: 'OFFICER' as const,
          departmentId: id,
        },
        {
          email: `supervisor.${short}@${DOMAIN}`,
          name: `Supervisor, ${name}`,
          role: 'SUPERVISOR' as const,
          departmentId: id,
        },
      ];
    }),
  ];
  const crypto = new CryptoService(env);
  // `emailVerifiedAt` stays empty: these addresses do not exist, so no case email goes there.
  const data = await Promise.all(
    people.map(async (person) => ({
      ...person,
      email: emailSchema.parse(person.email),
      passwordHash: await crypto.hashPassword(password),
    })),
  );
  const { count } = await prisma.user.createMany({
    data,
    skipDuplicates: true,
  });
  console.log(
    `Added ${count} demo accounts. ${data.length - count} existed already.`,
  );
}

try {
  const { SEED_DEMO_PASSWORD } = process.env;
  if (!SEED_DEMO_PASSWORD) {
    throw new Error('Set SEED_DEMO_PASSWORD in .env first.');
  }
  await seedDemoStaff(passwordSchema.parse(SEED_DEMO_PASSWORD));
} finally {
  await prisma.$disconnect();
}
