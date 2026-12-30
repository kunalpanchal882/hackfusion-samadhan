import type { Prisma, UserRole } from '../../generated/prisma/client.js';
import { FINISHED_CASE, OPEN_TASK } from './case-status.js';

type Tx = Prisma.TransactionClient;

/** The active officer in the department with the fewest open tasks, or null for the shared queue. */
export async function pickDutyOfficer(
  tx: Tx,
  departmentId: string,
): Promise<string | null> {
  const officers = await tx.user.findMany({
    where: { role: 'OFFICER', departmentId, disabledAt: null },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      _count: {
        select: { tasks: { where: { status: { in: [...OPEN_TASK] } } } },
      },
    },
  });
  return leastLoaded(officers, (officer) => officer._count.tasks);
}

/** The department's active supervisor with the fewest escalated cases, or null. */
export async function pickSupervisor(
  tx: Tx,
  departmentId: string,
): Promise<string | null> {
  const people = await tx.user.findMany({
    where: { role: 'SUPERVISOR', departmentId, disabledAt: null },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true, _count: { select: { escalatedCases: openCases } } },
  });
  return leastLoaded(people, (person) => person._count.escalatedCases);
}

/** The active senior officer with the fewest cases and stopped tasks, or null. */
export async function pickSeniorOfficer(tx: Tx): Promise<string | null> {
  const officers = await tx.user.findMany({
    where: { role: 'SENIOR_OFFICER', disabledAt: null },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      _count: { select: { heldTasks: true, escalatedCases: openCases } },
    },
  });
  return leastLoaded(
    officers,
    ({ _count }) => _count.heldTasks + _count.escalatedCases,
  );
}

const openCases = { where: { status: { notIn: [...FINISHED_CASE] } } };

function leastLoaded<T extends { id: string }>(
  people: T[],
  load: (person: T) => number,
): string | null {
  // `sort` is stable, so ties keep the oldest account first.
  return [...people].sort((a, b) => load(a) - load(b))[0]?.id ?? null;
}

export const activeStaff = (
  tx: Tx,
  role: UserRole,
  departmentId?: string,
): Promise<{ id: string }[]> =>
  tx.user.findMany({
    where: { role, departmentId, disabledAt: null },
    select: { id: true },
  });

/** Who must hear about danger to people: the department's supervisors, or else the senior officers. */
export async function urgentStaff(
  tx: Tx,
  departmentId: string,
): Promise<string[]> {
  const supervisors = await activeStaff(tx, 'SUPERVISOR', departmentId);
  const staff =
    supervisors.length > 0
      ? supervisors
      : await activeStaff(tx, 'SENIOR_OFFICER');
  return staff.map(({ id }) => id);
}

export async function citizenOf(
  tx: Tx,
  grievanceId: string,
): Promise<string | null> {
  const identity = await tx.grievanceIdentity.findUnique({
    where: { grievanceId },
    select: { conversation: { select: { citizenId: true } } },
  });
  return identity?.conversation.citizenId ?? null;
}
