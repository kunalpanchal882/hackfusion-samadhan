import type { PrismaClient } from '../src/generated/prisma/client.js';

/** Empties every table. Refuses to run against anything but the test database. */
export async function resetDatabase(prisma: PrismaClient) {
  const [{ name }] = await prisma.$queryRaw<
    { name: string }[]
  >`SELECT current_database() AS name`;
  if (name !== 'hackfusion_test') throw new Error(`Refusing to empty ${name}`);
  await prisma.$executeRaw`TRUNCATE "User", "OtpChallenge", "Conversation", "PolicyVersion", "PolicyImport", "DemoClock", "AuditLog", department_directory CASCADE`;
}
