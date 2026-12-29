import { randomUUID } from 'node:crypto';
import type {
  addTasksSchema,
  CaseTasks,
  decideLoopSchema,
  DepartmentTask,
  EscalatedCase,
  listTasksSchema,
  Page,
  requestTransferSchema,
  reviewTransferSchema,
  SeniorOfficerOverview,
} from '@hackfusion/shared';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { z } from 'zod';
import type { Actor } from '../auth/actor.js';
import { ClockService } from '../clock/clock.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PolicyService } from '../policy/policy.service.js';
import { dueAt } from '../policy/policy-rules.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  activeStaff,
  FINISHED_CASE,
  isFinished,
  lockCase,
  notify,
  OPEN_TASK,
  pickDutyOfficer,
  pickSeniorOfficer,
  pickSupervisor,
  queueWorkOrder,
  recordHistory,
} from './case-support.js';
import { hasCycle, isHandoffLoop } from './task-graph.js';

type Tx = Prisma.TransactionClient;

const person = { select: { id: true, name: true, role: true } } as const;
const taskInclude = {
  grievance: { select: { reference: true } },
  department: { select: { id: true, name: true } },
  assignee: person,
  holder: person,
  dependsOn: {
    select: { dependsOn: { select: { id: true, title: true, status: true } } },
  },
  transfers: { orderBy: { createdAt: 'asc' } },
} satisfies Prisma.DepartmentTaskInclude;
type TaskRecord = Prisma.DepartmentTaskGetPayload<{
  include: typeof taskInclude;
}>;

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: PolicyService,
    private readonly clock: ClockService,
  ) {}

  /** Call in the submission transaction. Every submitted ticket starts with this one task. */
  async openPrimaryTask(tx: Tx, grievanceId: string) {
    const item = await tx.grievance.findUniqueOrThrow({
      where: { id: grievanceId },
      include: { category: true },
    });
    if (
      !item.category ||
      !item.departmentId ||
      !item.dueAt ||
      item.slaDays === null
    ) {
      throw new Error('Apply the policy before opening the primary task');
    }
    return this.createTask(tx, {
      grievanceId,
      categoryId: item.category.id,
      departmentId: item.departmentId,
      assigneeId: item.assigneeId,
      title: item.category.subcategory,
      slaDays: item.slaDays,
      dueAt: item.dueAt,
      primary: true,
    });
  }

  async listForCase(actor: Actor, grievanceId: string): Promise<CaseTasks> {
    await this.assertCanView(actor, grievanceId);
    const tasks = await this.prisma.departmentTask.findMany({
      where: { grievanceId },
      include: taskInclude,
      orderBy: [{ primary: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }],
    });
    return {
      tasks: tasks.map((task) => this.toView(task, actor)),
      allRequiredComplete: tasks.every(isSettled),
    };
  }

  /** Officers and supervisors see their department. Senior officers see every department. */
  async list(
    actor: Actor,
    { status, cursor, limit }: z.output<typeof listTasksSchema>,
  ): Promise<Page<DepartmentTask>> {
    const tasks = await this.prisma.departmentTask.findMany({
      where: {
        status: status ?? { in: [...OPEN_TASK] },
        ...(actor.role !== 'SENIOR_OFFICER' && {
          departmentId: requireDepartment(actor),
        }),
        // Officers see their own work and the shared queue, not a colleague's.
        ...(actor.role === 'OFFICER' && {
          OR: [{ assigneeId: actor.userId }, { assigneeId: null }],
        }),
      },
      include: taskInclude,
      orderBy: [{ dueAt: 'asc' }, { id: 'asc' }],
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    });
    const items = tasks.slice(0, limit);
    return {
      items: items.map((task) => this.toView(task, actor)),
      nextCursor: tasks.length > limit ? items[items.length - 1].id : null,
    };
  }

  /** Splits a ticket across departments. The policy picks each department and deadline. */
  async addTasks(
    actor: Actor,
    grievanceId: string,
    { tasks }: z.output<typeof addTasksSchema>,
  ): Promise<CaseTasks> {
    await this.assertCanView(actor, grievanceId);
    await this.prisma.$transaction(async (tx) => {
      const rules = await this.policy.activeRules(tx);
      await lockCase(tx, grievanceId);
      const item = await tx.grievance.findUniqueOrThrow({
        where: { id: grievanceId },
        include: { tasks: { select: { id: true, status: true } } },
      });
      if (
        actor.role !== 'SENIOR_OFFICER' &&
        item.departmentId !== actor.departmentId
      ) {
        throw new ForbiddenException(
          'Only the lead department can split this case',
        );
      }
      if (!item.submittedAt || isFinished(item.status)) {
        throw new ConflictException(
          'Only an open, submitted case can be split',
        );
      }

      const refs = tasks.flatMap((task) => task.ref ?? []);
      if (new Set(refs).size !== refs.length) {
        throw new BadRequestException('Each ref must be unique');
      }
      // IDs are chosen first so new tasks can refer to each other in any order.
      const created = tasks.map((task) => ({ ...task, id: randomUUID() }));
      const ids = new Map(item.tasks.map((task) => [task.id, task.id]));
      for (const task of created) if (task.ref) ids.set(task.ref, task.id);
      const links = created.map((task) => ({
        id: task.id,
        dependsOn: resolveIds(task.dependsOn, ids),
      }));
      // Existing tasks cannot depend on new ones, so only the new links can form a cycle.
      if (hasCycle(new Map(links.map((link) => [link.id, link.dependsOn])))) {
        throw new BadRequestException('Tasks cannot wait for each other');
      }

      let sensitive = false;
      let identityHiding = false;
      for (const task of created) {
        const policy = rules.find(task.categoryId, item.taluka);
        if (!policy) {
          throw new BadRequestException(
            `Category ${task.categoryId} is not in the active policy`,
          );
        }
        sensitive ||= policy.category.sensitive;
        identityHiding ||= policy.category.identityHiding;
        await this.createTask(tx, {
          id: task.id,
          grievanceId,
          categoryId: task.categoryId,
          departmentId: policy.departmentId,
          assigneeId: await pickDutyOfficer(tx, policy.departmentId),
          title: task.title,
          required: task.required,
          slaDays: policy.slaDays,
          dueAt: dueAt(item.submittedAt, policy.slaDays),
        });
      }
      await tx.taskDependency.createMany({
        data: links.flatMap(({ id, dependsOn }) =>
          dependsOn.map((dependsOnId) => ({
            grievanceId,
            taskId: id,
            dependsOnId,
          })),
        ),
      });
      if (sensitive || identityHiding) {
        await tx.grievance.update({
          where: { id: grievanceId },
          data: {
            sensitive: item.sensitive || sensitive,
            identityHiding: item.identityHiding || identityHiding,
            reviewRequired: true,
          },
        });
      }
      await this.audit(tx, actor, 'CASE_SPLIT', grievanceId, grievanceId, {
        tasks: created.map((task) => task.id),
      });
    });
    return this.listForCase(actor, grievanceId);
  }

  setDependencies(actor: Actor, taskId: string, dependsOn: string[]) {
    return this.change(actor, taskId, async (tx, task) => {
      const item = await tx.grievance.findUniqueOrThrow({
        where: { id: task.grievanceId },
        select: { departmentId: true },
      });
      if (
        actor.role !== 'SENIOR_OFFICER' &&
        item.departmentId !== actor.departmentId
      ) {
        throw new ForbiddenException(
          'Only the lead department can change the order of work',
        );
      }
      if (task.status !== 'PENDING') {
        throw new ConflictException('This task has already started');
      }
      const siblings = await tx.departmentTask.findMany({
        where: { grievanceId: task.grievanceId },
        select: { id: true, dependsOn: { select: { dependsOnId: true } } },
      });
      const next = resolveIds(
        dependsOn,
        new Map(siblings.map(({ id }) => [id, id])),
      );
      const graph = new Map(
        siblings.map((sibling) => [
          sibling.id,
          sibling.id === taskId
            ? next
            : sibling.dependsOn.map((link) => link.dependsOnId),
        ]),
      );
      if (hasCycle(graph)) {
        throw new BadRequestException('Tasks cannot wait for each other');
      }
      await tx.taskDependency.deleteMany({ where: { taskId } });
      await tx.taskDependency.createMany({
        data: next.map((dependsOnId) => ({
          grievanceId: task.grievanceId,
          taskId,
          dependsOnId,
        })),
      });
      await this.audit(
        tx,
        actor,
        'TASK_ORDER_CHANGED',
        taskId,
        task.grievanceId,
        {
          dependsOn: next,
        },
      );
    });
  }

  start(actor: Actor, taskId: string) {
    return this.change(actor, taskId, async (tx, task) => {
      assertWorksOn(actor, task);
      if (task.heldAt) {
        throw new ConflictException(
          'A senior officer must decide on this task',
        );
      }
      if (task.status !== 'PENDING') {
        throw new ConflictException('This task has already started');
      }
      const item = await tx.grievance.findUniqueOrThrow({
        where: { id: task.grievanceId },
      });
      if (item.status === 'HUMAN_REVIEW') {
        throw new ConflictException(
          'The lead department must review this first',
        );
      }
      const waiting = waitingOn(task);
      if (waiting.length > 0) {
        throw new ConflictException(
          `Wait for: ${waiting.map(({ title }) => title).join(', ')}`,
        );
      }
      await tx.departmentTask.update({
        where: { id: taskId },
        data: {
          status: 'IN_PROGRESS',
          startedAt: this.clock.now(),
          // Starting a queued task claims it.
          ...(!task.assigneeId &&
            actor.role === 'OFFICER' && { assigneeId: actor.userId }),
        },
      });
      if (item.status === 'ASSIGNED' || item.status === 'REOPENED') {
        const started = await tx.grievance.update({
          where: { id: item.id },
          data: { status: 'IN_PROGRESS' },
        });
        await recordHistory(tx, started, this.clock.now(), 'Work started.');
      }
      await this.audit(tx, actor, 'TASK_STARTED', taskId, task.grievanceId);
    });
  }

  assign(actor: Actor, taskId: string, officerId: string) {
    return this.change(actor, taskId, async (tx, task) => {
      assertWorksOn(actor, task);
      if (task.status === 'COMPLETED' || task.status === 'CANCELLED') {
        throw new ConflictException('This task is finished');
      }
      const officer = await tx.user.findFirst({
        where: {
          id: officerId,
          role: 'OFFICER',
          departmentId: task.departmentId,
          disabledAt: null,
        },
      });
      if (!officer) {
        throw new BadRequestException(
          "Choose an active officer in this task's department",
        );
      }
      if (task.assigneeId === officerId) return;
      await tx.departmentTask.update({
        where: { id: taskId },
        data: { assigneeId: officerId },
      });
      const now = this.clock.now();
      if (task.primary) {
        const item = await tx.grievance.update({
          where: { id: task.grievanceId },
          data: { assigneeId: officerId },
        });
        await recordHistory(tx, item, now, 'Assigned to another officer.');
      }
      await notify(tx, [officerId], {
        topic: 'task.assigned',
        key: `assign:${taskId}:${now.toISOString()}`,
        grievanceId: task.grievanceId,
        variables: { taskId },
      });
      await this.audit(tx, actor, 'TASK_ASSIGNED', taskId, task.grievanceId, {
        officerId,
      });
    });
  }

  addProgress(actor: Actor, taskId: string, note: string) {
    return this.change(actor, taskId, async (tx, task) => {
      assertWorksOn(actor, task);
      if (task.status !== 'IN_PROGRESS') {
        throw new ConflictException('Start this task first');
      }
      await tx.departmentTask.update({
        where: { id: taskId },
        data: { progressVersion: { increment: 1 } },
      });
      await this.audit(tx, actor, 'TASK_PROGRESS', taskId, task.grievanceId, {
        note,
      });
    });
  }

  complete(actor: Actor, taskId: string, note: string) {
    return this.change(actor, taskId, async (tx, task) => {
      assertWorksOn(actor, task);
      if (task.status !== 'IN_PROGRESS') {
        throw new ConflictException('Start this task first');
      }
      await tx.departmentTask.update({
        where: { id: taskId },
        data: {
          status: 'COMPLETED',
          completedAt: this.clock.now(),
          completionNote: note,
          progressVersion: { increment: 1 },
        },
      });
      await tx.transferRequest.updateMany({
        where: { taskId, status: 'PENDING' },
        data: {
          status: 'REJECTED',
          reviewNote: 'The task was completed first',
          reviewedAt: this.clock.now(),
        },
      });
      await this.audit(tx, actor, 'TASK_COMPLETED', taskId, task.grievanceId);

      const dependents = await tx.departmentTask.findMany({
        where: {
          status: 'PENDING',
          assigneeId: { not: null },
          dependsOn: { some: { dependsOnId: taskId } },
        },
        include: taskInclude,
      });
      for (const ready of dependents.filter((d) => !waitingOn(d).length)) {
        await notify(tx, [ready.assigneeId!], {
          topic: 'task.ready',
          key: `ready:${ready.id}:${taskId}`,
          grievanceId: task.grievanceId,
          variables: { taskId: ready.id },
        });
      }
    });
  }

  /** Stops the task instead when the request would close a hand-off loop. */
  requestTransfer(
    actor: Actor,
    taskId: string,
    { toDepartmentId, reason }: z.output<typeof requestTransferSchema>,
  ) {
    return this.change(actor, taskId, async (tx, task) => {
      assertWorksOn(actor, task);
      assertCanMove(task);
      if (toDepartmentId === task.departmentId) {
        throw new BadRequestException('The task is already there');
      }
      if (task.transfers.some((transfer) => transfer.status === 'PENDING')) {
        throw new ConflictException(
          'A transfer is already waiting for approval',
        );
      }
      if (
        !(await tx.department.findUnique({ where: { id: toDepartmentId } }))
      ) {
        throw new BadRequestException('The department does not exist');
      }

      const loop = isHandoffLoop(
        toDepartmentId,
        task.progressVersion,
        task.transfers.filter((transfer) => transfer.status === 'APPROVED'),
      );
      const request = await tx.transferRequest.create({
        data: {
          grievanceId: task.grievanceId,
          taskId,
          fromDepartmentId: task.departmentId,
          toDepartmentId,
          requestedById: actor.userId,
          reason,
          progressVersion: task.progressVersion,
          status: loop ? 'STOPPED_LOOP' : 'PENDING',
        },
      });
      if (loop) {
        await this.stopLoop(tx, actor, task, request.id);
        return;
      }
      const supervisors = await activeStaff(
        tx,
        'SUPERVISOR',
        task.departmentId,
      );
      await notify(
        tx,
        supervisors.map(({ id }) => id),
        {
          topic: 'transfer.requested',
          key: request.id,
          grievanceId: task.grievanceId,
          variables: { taskId, transferId: request.id },
        },
      );
      await this.audit(
        tx,
        actor,
        'TRANSFER_REQUESTED',
        taskId,
        task.grievanceId,
        {
          toDepartmentId,
        },
      );
    });
  }

  async reviewTransfer(
    actor: Actor,
    transferId: string,
    { approve, note }: z.output<typeof reviewTransferSchema>,
  ) {
    const found = await this.prisma.transferRequest.findUnique({
      where: { id: transferId },
      select: { taskId: true },
    });
    if (!found) throw new NotFoundException('Transfer not found');
    return this.change(actor, found.taskId, async (tx, task) => {
      const request = task.transfers.find(({ id }) => id === transferId)!;
      if (
        actor.role !== 'SENIOR_OFFICER' &&
        actor.departmentId !== request.fromDepartmentId
      ) {
        throw new ForbiddenException(
          "Only the sending department's supervisor can decide",
        );
      }
      if (request.status !== 'PENDING') {
        throw new ConflictException('This transfer was already decided');
      }
      await tx.transferRequest.update({
        where: { id: transferId },
        data: {
          status: approve ? 'APPROVED' : 'REJECTED',
          reviewedById: actor.userId,
          reviewNote: note,
          reviewedAt: this.clock.now(),
        },
      });
      if (approve) {
        assertCanMove(task);
        await this.moveTask(tx, task, request.toDepartmentId, transferId);
      }
      await notify(tx, [request.requestedById], {
        topic: 'transfer.decided',
        key: transferId,
        grievanceId: task.grievanceId,
        variables: { taskId: task.id, approved: approve },
      });
      await this.audit(
        tx,
        actor,
        approve ? 'TRANSFER_APPROVED' : 'TRANSFER_REJECTED',
        task.id,
        task.grievanceId,
        { transferId },
      );
    });
  }

  /** The senior officer ends a stopped loop by naming the department that must do the work. */
  decideLoop(
    actor: Actor,
    taskId: string,
    { departmentId, reason }: z.output<typeof decideLoopSchema>,
  ) {
    return this.change(actor, taskId, async (tx, task) => {
      if (!task.heldAt) {
        throw new ConflictException('This task is not stopped');
      }
      if (!(await tx.department.findUnique({ where: { id: departmentId } }))) {
        throw new BadRequestException('The department does not exist');
      }
      await tx.departmentTask.update({
        where: { id: taskId },
        // The decision counts as progress, so the department can start with a clean record.
        data: {
          heldAt: null,
          holderId: null,
          progressVersion: { increment: 1 },
        },
      });
      if (departmentId !== task.departmentId) {
        const transfer = await tx.transferRequest.create({
          data: {
            grievanceId: task.grievanceId,
            taskId,
            fromDepartmentId: task.departmentId,
            toDepartmentId: departmentId,
            requestedById: actor.userId,
            reviewedById: actor.userId,
            reviewedAt: this.clock.now(),
            reason,
            // The old value, so this move does not count against the new department.
            progressVersion: task.progressVersion,
            status: 'APPROVED',
          },
        });
        await this.moveTask(tx, task, departmentId, transfer.id);
      }
      const stillHeld = await tx.departmentTask.count({
        where: { grievanceId: task.grievanceId, heldAt: { not: null } },
      });
      if (stillHeld === 0) {
        await tx.escalationAlert.updateMany({
          where: {
            grievanceId: task.grievanceId,
            kind: 'HANDOFF_LOOP',
            resolvedAt: null,
          },
          data: {
            resolvedAt: this.clock.now(),
            acknowledgedAt: this.clock.now(),
            acknowledgedById: actor.userId,
          },
        });
      }
      await this.audit(tx, actor, 'LOOP_DECIDED', taskId, task.grievanceId, {
        departmentId,
        reason,
      });
    });
  }

  async seniorOverview(actor: Actor): Promise<SeniorOfficerOverview> {
    const now = this.clock.now();
    const open = { in: [...OPEN_TASK] };
    const caseSelect = {
      id: true,
      reference: true,
      categoryId: true,
      departmentId: true,
      submittedAt: true,
      dueAt: true,
      escalationDueAt: true,
      attentionReason: true,
    } as const;
    const unfinished = { status: { notIn: [...FINISHED_CASE] } };
    const [
      stopped,
      escalated,
      flagged,
      departments,
      openCounts,
      overdueCounts,
    ] = await Promise.all([
      this.prisma.departmentTask.findMany({
        where: { heldAt: { not: null } },
        include: taskInclude,
        orderBy: { heldAt: 'asc' },
        take: 100,
      }),
      this.prisma.grievance.findMany({
        where: { ...unfinished, escalationLevel: 'SENIOR_OFFICER' },
        select: caseSelect,
        orderBy: { escalationDueAt: 'asc' },
        take: 100,
      }),
      this.prisma.grievance.findMany({
        where: { ...unfinished, attentionFlaggedAt: { not: null } },
        select: caseSelect,
        orderBy: { attentionFlaggedAt: 'asc' },
        take: 100,
      }),
      this.prisma.department.findMany({
        select: { id: true, name: true },
        orderBy: { id: 'asc' },
      }),
      this.prisma.departmentTask.groupBy({
        by: ['departmentId'],
        where: { status: open },
        _count: true,
      }),
      this.prisma.departmentTask.groupBy({
        by: ['departmentId'],
        where: { status: open, dueAt: { lt: now } },
        _count: true,
      }),
    ]);
    const openBy = new Map(openCounts.map((c) => [c.departmentId, c._count]));
    const lateBy = new Map(
      overdueCounts.map((c) => [c.departmentId, c._count]),
    );
    const toCase = (item: (typeof escalated)[number]): EscalatedCase => ({
      ...item,
      submittedAt: item.submittedAt?.toISOString() ?? null,
      dueAt: item.dueAt?.toISOString() ?? null,
      escalationDueAt: item.escalationDueAt?.toISOString() ?? null,
    });
    return {
      stoppedTransfers: stopped.map((task) => this.toView(task, actor)),
      escalatedCases: escalated.map(toCase),
      needsIntervention: flagged.map(toCase),
      departments: departments.map((department) => ({
        ...department,
        openTasks: openBy.get(department.id) ?? 0,
        overdueTasks: lateBy.get(department.id) ?? 0,
      })),
    };
  }

  /** Locks the ticket, reloads the task, applies the change and returns the new view. */
  private async change(
    actor: Actor,
    taskId: string,
    apply: (tx: Tx, task: TaskRecord) => Promise<void>,
  ): Promise<DepartmentTask> {
    const found = await this.prisma.departmentTask.findUnique({
      where: { id: taskId },
      select: { grievanceId: true },
    });
    if (!found) throw new NotFoundException('Task not found');
    await this.assertCanView(actor, found.grievanceId);
    return this.prisma.$transaction(async (tx) => {
      // Same order as an activation: policy lock first, then the ticket.
      await this.policy.activeRules(tx);
      await lockCase(tx, found.grievanceId);
      const load = () =>
        tx.departmentTask.findUniqueOrThrow({
          where: { id: taskId },
          include: taskInclude,
        });
      const { status } = await tx.grievance.findUniqueOrThrow({
        where: { id: found.grievanceId },
        select: { status: true },
      });
      if (isFinished(status))
        throw new ConflictException('This case is closed');
      await apply(tx, await load());
      return this.toView(await load(), actor);
    });
  }

  private async createTask(
    tx: Tx,
    data: Prisma.DepartmentTaskUncheckedCreateInput & { dueAt: Date },
  ) {
    const task = await tx.departmentTask.create({
      data: { ...data, createdAt: this.clock.now() },
    });
    await queueWorkOrder(tx, {
      key: `route:${task.id}`,
      kind: 'ROUTE',
      grievanceId: task.grievanceId,
      taskId: task.id,
      departmentId: task.departmentId,
      dueAt: task.dueAt,
    });
    if (task.assigneeId) {
      await notify(tx, [task.assigneeId], {
        topic: 'task.assigned',
        key: `route:${task.id}`,
        grievanceId: task.grievanceId,
        variables: { taskId: task.id },
      });
    }
    return task;
  }

  /** The deadline stays the same: moving work never buys more time. */
  private async moveTask(
    tx: Tx,
    task: TaskRecord,
    departmentId: string,
    transferId: string,
  ) {
    const assigneeId = await pickDutyOfficer(tx, departmentId);
    await tx.departmentTask.update({
      where: { id: task.id },
      data: { departmentId, assigneeId, status: 'PENDING', startedAt: null },
    });
    if (task.primary) {
      const { escalationLevel } = await tx.grievance.findUniqueOrThrow({
        where: { id: task.grievanceId },
        select: { escalationLevel: true },
      });
      const item = await tx.grievance.update({
        where: { id: task.grievanceId },
        data: {
          departmentId,
          assigneeId,
          // The supervisor level belongs to whichever department now leads the case.
          ...(escalationLevel === 'SUPERVISOR' && {
            escalationOwnerId: await pickSupervisor(tx, departmentId),
          }),
        },
      });
      await recordHistory(
        tx,
        item,
        this.clock.now(),
        `Lead task moved from ${task.departmentId} to ${departmentId}.`,
      );
    }
    await queueWorkOrder(tx, {
      key: `transfer:${transferId}`,
      kind: 'TRANSFER',
      grievanceId: task.grievanceId,
      taskId: task.id,
      departmentId,
      dueAt: task.dueAt,
    });
    if (assigneeId) {
      await notify(tx, [assigneeId], {
        topic: 'task.assigned',
        key: `transfer:${transferId}`,
        grievanceId: task.grievanceId,
        variables: { taskId: task.id },
      });
    }
  }

  private async stopLoop(
    tx: Tx,
    actor: Actor,
    task: TaskRecord,
    transferId: string,
  ) {
    const now = this.clock.now();
    const holderId = await pickSeniorOfficer(tx);
    await tx.departmentTask.update({
      where: { id: task.id },
      data: { heldAt: now, holderId },
    });
    // Skips the insert when an open loop alert already exists for this ticket.
    await tx.escalationAlert.createMany({
      skipDuplicates: true,
      data: {
        grievanceId: task.grievanceId,
        departmentId: task.departmentId,
        kind: 'HANDOFF_LOOP',
        reason: 'Departments returned the same task without progress',
        raisedAt: now,
      },
    });
    if (holderId) {
      await notify(tx, [holderId], {
        topic: 'transfer.loop',
        key: transferId,
        grievanceId: task.grievanceId,
        variables: { taskId: task.id },
      });
    } else {
      // Nobody can take responsibility yet, so make sure a person notices.
      await tx.grievance.update({
        where: { id: task.grievanceId },
        data: {
          attentionFlaggedAt: now,
          attentionReason:
            'A transfer loop stopped, but no senior officer exists',
        },
      });
      const admins = await activeStaff(tx, 'ADMIN');
      await notify(
        tx,
        admins.map(({ id }) => id),
        {
          topic: 'senior-officer.missing',
          key: transferId,
          grievanceId: task.grievanceId,
        },
      );
    }
    await this.audit(
      tx,
      actor,
      'TRANSFER_LOOP_STOPPED',
      task.id,
      task.grievanceId,
      {
        transferId,
        holderId,
      },
    );
  }

  /** Answers 404, not 403, so nobody learns which ticket IDs exist. */
  private async assertCanView(actor: Actor, grievanceId: string) {
    const visible = await this.prisma.grievance.findFirst({
      where: { id: grievanceId, ...caseScope(actor) },
      select: { id: true },
    });
    if (!visible) throw new NotFoundException('Case not found');
  }

  private toView(task: TaskRecord, actor: Actor): DepartmentTask {
    const waiting = waitingOn(task);
    const staff = actor.role !== 'CITIZEN';
    const open = task.status === 'PENDING' || task.status === 'IN_PROGRESS';
    return {
      id: task.id,
      grievanceId: task.grievanceId,
      reference: task.grievance.reference,
      title: task.title,
      categoryId: task.categoryId,
      department: task.department,
      primary: task.primary,
      required: task.required,
      status: task.status,
      dueAt: task.dueAt.toISOString(),
      overdue: open && task.dueAt < this.clock.now(),
      canStart: task.status === 'PENDING' && !task.heldAt && !waiting.length,
      waitingOn: waiting,
      loopStopped: task.heldAt !== null,
      responsible: staff ? (task.holder ?? task.assignee) : null,
      transfers: staff
        ? task.transfers.map((transfer) => ({
            id: transfer.id,
            fromDepartmentId: transfer.fromDepartmentId,
            toDepartmentId: transfer.toDepartmentId,
            reason: transfer.reason,
            status: transfer.status,
            createdAt: transfer.createdAt.toISOString(),
          }))
        : [],
    };
  }

  private audit(
    tx: Tx,
    actor: Actor,
    action: string,
    entityId: string,
    grievanceId: string,
    metadata: Prisma.InputJsonObject = {},
  ) {
    return tx.auditLog.create({
      data: {
        actor: 'HUMAN_OFFICER',
        userId: actor.userId,
        action,
        entityType: action === 'CASE_SPLIT' ? 'Grievance' : 'DepartmentTask',
        entityId,
        grievanceId,
        summary: `${action} by ${actor.role}`,
        metadata,
        createdAt: this.clock.now(),
      },
    });
  }
}

/** Which tickets a person may open. Any department with a task on the ticket can see it. */
export function caseScope(actor: Actor): Prisma.GrievanceWhereInput {
  switch (actor.role) {
    case 'CITIZEN':
      return { identity: { conversation: { citizenId: actor.userId } } };
    case 'OFFICER':
    case 'SUPERVISOR': {
      const departmentId = requireDepartment(actor);
      return {
        submittedAt: { not: null },
        OR: [{ departmentId }, { tasks: { some: { departmentId } } }],
      };
    }
    case 'SENIOR_OFFICER':
      return { submittedAt: { not: null } };
    case 'ADMIN':
      return { id: { in: [] } };
  }
}

function requireDepartment(actor: Actor): string {
  if (!actor.departmentId) {
    throw new ForbiddenException('Your account has no department');
  }
  return actor.departmentId;
}

function assertWorksOn(actor: Actor, task: TaskRecord) {
  if (actor.role === 'SENIOR_OFFICER') return;
  if (actor.departmentId !== task.departmentId) {
    throw new ForbiddenException('This task belongs to another department');
  }
  if (
    actor.role === 'OFFICER' &&
    task.assigneeId &&
    task.assigneeId !== actor.userId
  ) {
    throw new ForbiddenException('This task is assigned to someone else');
  }
}

function assertCanMove(task: TaskRecord) {
  if (task.heldAt) {
    throw new ConflictException('Transfers are stopped for this task');
  }
  if (task.status !== 'PENDING' && task.status !== 'IN_PROGRESS') {
    throw new ConflictException('A finished task cannot move');
  }
}

/** A cancelled prerequisite no longer blocks anyone. */
const waitingOn = (task: TaskRecord) =>
  task.dependsOn
    .map((link) => link.dependsOn)
    .filter(({ status }) => status === 'PENDING' || status === 'IN_PROGRESS')
    .map(({ id, title }) => ({ id, title }));

export const isSettled = (task: { required: boolean; status: string }) =>
  !task.required || task.status === 'COMPLETED' || task.status === 'CANCELLED';

function resolveIds(names: string[], ids: Map<string, string>): string[] {
  return [...new Set(names)].map((name) => {
    const id = ids.get(name);
    if (!id) throw new BadRequestException(`Unknown task "${name}"`);
    return id;
  });
}
