import type { INestApplication } from '@nestjs/common';
import type { UserRole } from '../src/generated/prisma/client.js';
import { SessionsService } from '../src/modules/auth/services/sessions.service.js';
import { SESSION_COOKIE } from '../src/constants/auth.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** Creates an account with a real session, skipping the sign-in steps tested elsewhere. */
export async function signedIn(
  app: INestApplication,
  role: UserRole,
  departmentId: string | null = null,
) {
  const prisma = app.get(PrismaService);
  const user = await prisma.user.create({
    data: { role, departmentId, name: `${role} ${departmentId ?? ''}`.trim() },
  });
  const { token } = await app.get(SessionsService).create(user);
  return { user, cookie: `${SESSION_COOKIE}=${token}` };
}
