import { Prisma } from '../generated/prisma/client.js';

/** True for a Prisma error such as P2002 (unique), P2003 (foreign key) or P2025 (not found). */
export function isPrismaError(error: unknown, code: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  );
}
