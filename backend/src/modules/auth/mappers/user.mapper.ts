import type { User } from '@hackfusion/shared';
import type { User as UserRecord } from '../../../generated/prisma/client.js';

/** The only shape in which a user leaves the API. Never spread the record. */
export function toUser(user: UserRecord): User {
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    name: user.name,
    role: user.role,
    language: user.language,
    departmentId: user.departmentId,
    disabled: user.disabledAt !== null,
    createdAt: user.createdAt.toISOString(),
  };
}
