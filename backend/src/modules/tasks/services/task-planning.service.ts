import { randomUUID } from 'node:crypto';
import type { addTasksSchema, CaseTasks } from '@hackfusion/shared';
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import type { z } from 'zod';
import type { Grievance, Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { pickDutyOfficer } from '../../case-core/assignment.js';
import { assertCaseVisible, caseScope } from '../../case-core/case-access.js';
import {
  notify,
  queueWorkOrder,
  recordHistory,
} from '../../case-core/case-events.js';
import {
  hasNewTargetDate,
  notifyCitizen,
} from '../../case-core/citizen-updates.js';
import { lockCase } from '../../case-core/case-lock.js';
import { recordDepartment } from '../../case-core/department-updates.js';
import { isFinished } from '../../case-core/case-status.js';
import { finishDate } from '../../case-core/finish-date.js';
import { alignPriorities } from '../../case-core/task-priorities.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { PlanRoundsService } from '../../plans/services/plan-rounds.service.js';
import { dueAt, type PolicyRules } from '../../policy/domain/policy-rules.js';
import { PolicyService } from '../../policy/services/policy.service.js';
import { hasCycle } from '../domain/task-graph.js';
import { resolveIds } from '../domain/task-rules.js';
import { TaskChangesService } from './task-changes.service.js';
import { assertLeads } from './task-permissions.js';
import { TaskQueriesService } from './task-queries.service.js';

type Tx = Prisma.TransactionClient;

@Injectable()
export class TaskPlanningService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: PolicyService,
    private readonly changes: TaskChangesService,
    private readonly queries: TaskQueriesService,
    private readonly rounds: PlanRoundsService,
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
      priority: item.priority ?? item.category.defaultPriority,
      slaDays: item.slaDays,
      dueAt: item.dueAt,
      primary: true,
    });
  }

  /** Splits a ticket across departments. The policy picks each department and deadline. */
  async addTasks(
    actor: Actor,
    grievanceId: string,
    { tasks }: z.output<typeof addTasksSchema>,
  ): Promise<CaseTasks> {
    await assertCaseVisible(this.prisma, grievanceId, caseScope(actor));
    await this.prisma.$transaction(async (tx) => {
      const rules = await this.policy.activeRules(tx);
      await lockCase(tx, grievanceId);
      const item = await tx.grievance.findUniqueOrThrow({
        where: { id: grievanceId },
        include: {
          tasks: { select: { id: true, status: true, departmentId: true } },
        },
      });
      assertLeads(actor, item.departmentId);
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
        dependsOn: idsOrThrow(task.dependsOn, ids),
      }));
      // Existing tasks cannot depend on new ones, so only the new links can form a cycle.
      if (hasCycle(new Map(links.map((link) => [link.id, link.dependsOn])))) {
        throw new BadRequestException('Tasks cannot wait for each other');
      }

      const departments = await this.createForPolicy(tx, rules, item, created);
      const involved = new Set(
        item.tasks
          .filter(({ status }) => status !== 'CANCELLED')
          .map(({ departmentId }) => departmentId),
      );
      for (const added of departments) {
        if (involved.has(added)) continue;
        await recordDepartment(
          tx,
          grievanceId,
          added,
          'DEPARTMENT_ADDED',
          this.clock.now(),
        );
      }
      await this.extendDeadline(tx, item);
      await tx.taskDependency.createMany({
        data: links.flatMap(({ id, dependsOn }) =>
          dependsOn.map((dependsOnId) => ({
            grievanceId,
            taskId: id,
            dependsOnId,
          })),
        ),
      });
      await alignPriorities(tx, grievanceId);
      await this.rounds.open(tx, actor, grievanceId);
      await this.changes.audit(
        tx,
        actor,
        'CASE_SPLIT',
        grievanceId,
        grievanceId,
        {
          tasks: created.map((task) => task.id),
        },
      );
    });
    return this.queries.listForCase(actor, grievanceId);
  }

  /** A department with a later date moves the date the citizen was promised. */
  private async extendDeadline(tx: Tx, item: Grievance) {
    const deadline = await finishDate(tx, item.id, item.dueAt!);
    if (deadline.getTime() === item.dueAt!.getTime()) return;
    const updated = await tx.grievance.update({
      where: { id: item.id },
      data: { dueAt: deadline },
    });
    const entry = await recordHistory(
      tx,
      updated,
      this.clock.now(),
      'DEADLINE_CHANGED',
      'Another department needs more time.',
    );
    if (hasNewTargetDate(item, updated)) {
      await notifyCitizen(tx, item.id, 'case.deadline', entry.id);
    }
  }

  /**
   * Creates each task under the policy of its own category, and adds any protection it brings.
   * Returns the departments that got work.
   */
  private async createForPolicy(
    tx: Tx,
    rules: PolicyRules,
    item: Grievance,
    tasks: (z.output<typeof addTasksSchema>['tasks'][number] & {
      id: string;
    })[],
  ): Promise<Set<string>> {
    const departments = new Set<string>();
    let { sensitive, identityHiding, reviewRequired } = item;
    for (const task of tasks) {
      const policy = rules.find(task.categoryId, item.taluka);
      if (!policy) {
        throw new BadRequestException(
          `Category ${task.categoryId} is not in the active policy`,
        );
      }
      sensitive ||= policy.category.sensitive;
      identityHiding ||= policy.category.identityHiding;
      reviewRequired ||= policy.identityProtected;
      departments.add(policy.departmentId);
      await this.createTask(tx, {
        id: task.id,
        grievanceId: item.id,
        categoryId: task.categoryId,
        departmentId: policy.departmentId,
        assigneeId: await pickDutyOfficer(tx, policy.departmentId),
        title: task.title,
        required: task.required,
        priority: task.priority ?? policy.category.defaultPriority,
        slaDays: policy.slaDays,
        dueAt: dueAt(item.submittedAt!, policy.slaDays),
      });
    }
    await tx.grievance.update({
      where: { id: item.id },
      data: { sensitive, identityHiding, reviewRequired },
    });
    return departments;
  }

  setDependencies(actor: Actor, taskId: string, dependsOn: string[]) {
    return this.changes.run(actor, taskId, async (tx, task) => {
      const item = await tx.grievance.findUniqueOrThrow({
        where: { id: task.grievanceId },
        select: { departmentId: true },
      });
      assertLeads(actor, item.departmentId);
      await this.rounds.assertMayChange(tx, actor, task.grievanceId);
      if (task.status !== 'PENDING') {
        throw new ConflictException('This task has already started');
      }
      const siblings = await tx.departmentTask.findMany({
        where: { grievanceId: task.grievanceId },
        select: { id: true, dependsOn: { select: { dependsOnId: true } } },
      });
      const next = idsOrThrow(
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
      await alignPriorities(tx, task.grievanceId);
      // The word of a senior officer is final, so nobody has to agree with it.
      if (actor.role !== 'SENIOR_OFFICER') {
        await this.rounds.open(tx, actor, task.grievanceId);
      }
      await this.changes.audit(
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
}

function idsOrThrow(names: string[], known: Map<string, string>): string[] {
  const { ids, unknown } = resolveIds(names, known);
  if (unknown) throw new BadRequestException(`Unknown task "${unknown}"`);
  return ids;
}
