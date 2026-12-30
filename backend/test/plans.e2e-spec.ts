import { randomUUID } from 'node:crypto';
import type {
  CasePlan,
  CaseTasks,
  DepartmentTask,
  Page,
  PlanToAnswer,
  SeniorOfficerOverview,
  TimelineEntry,
} from '@hackfusion/shared';
import request from 'supertest';
import {
  PLAN_ANSWER_MS,
  PLAN_DISPUTE_REASON,
  URGENT_PLAN_ANSWER_MS,
} from '../src/constants/plans.js';
import { DeadlineChecksService } from '../src/modules/cases/services/deadline-checks.service.js';
import { ClockService } from '../src/modules/clock/services/clock.service.js';
import { PolicyImportService } from '../src/modules/policy/services/policy-import.service.js';
import { createTestApp } from './create-app.js';
import { v1 } from './policy-fixtures.js';
import { resetDatabase } from './reset-database.js';
import { signedIn } from './staff-session.js';
import { submitCase } from './submitted-case.js';

const API = '/api/v1';
type Person = Awaited<ReturnType<typeof signedIn>>;

// A burst pipe leads. The road waits for it, and a fallen streetlight is dangerous.
describe('The order of work between departments (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let lightCategory: string;
  let citizen: Person, senior: Person, admin: Person;
  let water: Person, waterBoss: Person, roadBoss: Person, lightBoss: Person;
  const http = () => request(ctx.app.getHttpServer());
  const get = (who: Person, path: string) =>
    http().get(`${API}${path}`).set('Cookie', who.cookie);
  const post = (who: Person, path: string, body: object = {}) =>
    http().post(`${API}${path}`).set('Cookie', who.cookie).send(body);
  const change = (who: Person, id: string, body: object) =>
    http()
      .put(`${API}/grievances/${id}/plan`)
      .set('Cookie', who.cookie)
      .send(body);
  const answer = (who: Person, id: string, round: number, reason?: string) =>
    post(who, `/grievances/${id}/plan/answers`, {
      round,
      agree: !reason,
      ...(reason && { reason }),
    });
  const write = (who: Person, id: string, text: string, key = randomUUID()) =>
    post(who, `/grievances/${id}/plan/messages`, {
      clientMessageId: key,
      text,
    });

  const planOf = async (who: Person, id: string) =>
    (await get(who, `/grievances/${id}/plan`).expect(200)).body as CasePlan;
  const tasksOf = async (who: Person, id: string) =>
    ((await get(who, `/grievances/${id}/tasks`).expect(200)).body as CaseTasks)
      .tasks;
  const waiting = async (who: Person) =>
    ((await get(who, '/plans').expect(200)).body as PlanToAnswer[]).map(
      ({ id }) => id,
    );
  const disputed = async () =>
    (
      (await get(senior, '/senior-officer/overview').expect(200))
        .body as SeniorOfficerOverview
    ).disputedPlans;
  const told = (topic: string, grievanceId: string, who?: Person) =>
    ctx.prisma.notification.count({
      where: { topic, grievanceId, recipientId: who?.user.id },
    });

  /** `light` is the priority of the streetlight task. */
  async function split(light = 'HIGH', by = waterBoss) {
    const { id } = await submitCase(ctx.app, {
      citizenId: citizen.user.id,
      categoryId: 'C003',
      taluka: 'Nanded',
      submittedAt: new Date(),
    });
    const [pipe] = await tasksOf(water, id);
    await post(by, `/grievances/${id}/tasks`, {
      tasks: [
        {
          categoryId: 'C001',
          title: 'Repair the road',
          dependsOn: [pipe.id],
          priority: 'LOW',
        },
        {
          categoryId: lightCategory,
          title: 'Secure the streetlight',
          priority: light,
        },
      ],
    }).expect(201);
    const tasks = await tasksOf(water, id);
    const named = (title: string) =>
      tasks.find((task) => task.title === title)!;
    return {
      id,
      pipe: tasks.find(({ primary }) => primary)!,
      road: named('Repair the road'),
      light: named('Secure the streetlight'),
    };
  }
  type Split = Awaited<ReturnType<typeof split>>;
  /** The same order again, with changes to single tasks. */
  const order = (
    { pipe, road, light }: Split,
    changes: Record<string, object> = {},
  ) =>
    [pipe, road, light].map((task) => ({
      id: task.id,
      priority: task.priority,
      dependsOn: task.waitingOn.map(({ id }) => id),
      ...changes[task.title],
    }));

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    await ctx.app.get(PolicyImportService).import('V1', v1, null);
    lightCategory = (
      await ctx.prisma.grievanceCategory.findFirstOrThrow({
        where: { responsibleDepartmentId: 'D005', active: true },
        orderBy: { id: 'asc' },
      })
    ).id;
    const app = ctx.app;
    citizen = await signedIn(app, 'CITIZEN');
    senior = await signedIn(app, 'SENIOR_OFFICER');
    admin = await signedIn(app, 'ADMIN');
    const { departmentId } = await submitCase(app, {
      citizenId: citizen.user.id,
      categoryId: 'C003',
      taluka: 'Nanded',
      submittedAt: new Date(),
    });
    const { responsibleDepartmentId } =
      await ctx.prisma.grievanceCategory.findUniqueOrThrow({
        where: { id: 'C001' },
      });
    water = await signedIn(app, 'OFFICER', departmentId!);
    waterBoss = await signedIn(app, 'SUPERVISOR', departmentId!);
    roadBoss = await signedIn(app, 'SUPERVISOR', responsibleDepartmentId);
    lightBoss = await signedIn(app, 'SUPERVISOR', 'D005');
  });
  beforeEach(() => ctx.app.get(ClockService).set(null));
  afterAll(async () => {
    await ctx.app.get(ClockService).set(null);
    await ctx.app.close();
  });

  it('asks nobody while one department works alone', async () => {
    const { id } = await submitCase(ctx.app, {
      citizenId: citizen.user.id,
      categoryId: 'C003',
      taluka: 'Nanded',
      submittedAt: new Date(),
    });
    await get(waterBoss, `/grievances/${id}/plan`).expect(404);
    await write(waterBoss, id, 'Anyone here?').expect(404);
  });

  it('gives every task its own priority and starts dangerous work at once', async () => {
    const { id, pipe, road, light } = await split('CRITICAL');
    expect(road.priority).toBe('LOW');
    expect(light.priority).toBe('CRITICAL');
    expect(pipe.priority).not.toBe('CRITICAL');
    // The case is as urgent as its most urgent task.
    expect(
      (await ctx.prisma.grievance.findUniqueOrThrow({ where: { id } }))
        .priority,
    ).toBe('CRITICAL');
    expect(await planOf(waterBoss, id)).toMatchObject({ status: 'OPEN' });
    await post(lightBoss, `/tasks/${light.id}/start`).expect(200);
    // The citizen follows the work, not how staff rank it.
    expect(
      (await tasksOf(citizen, id)).every(({ priority }) => priority === null),
    ).toBe(true);
    await get(citizen, `/grievances/${id}/plan`).expect(403);
  });

  it('settles when every department agrees', async () => {
    const { id } = await split();
    // The lead suggested the order, so only the others are asked.
    expect(await waiting(waterBoss)).not.toContain(id);
    expect(await waiting(roadBoss)).toContain(id);
    expect(await told('plan.answer-needed', id)).toBe(2);
    const plan = await planOf(roadBoss, id);
    expect(plan).toMatchObject({
      status: 'OPEN',
      canAnswer: true,
      canChange: false,
    });

    await answer(roadBoss, id, plan.round).expect(204);
    await answer(roadBoss, id, plan.round).expect(409);
    expect((await planOf(roadBoss, id)).status).toBe('OPEN');
    await answer(lightBoss, id, plan.round).expect(204);

    const settled = await planOf(waterBoss, id);
    expect(settled).toMatchObject({ status: 'AGREED', canAnswer: false });
    expect(settled.departments.map((item) => item.answer)).toEqual([
      'AGREED',
      'AGREED',
      'AGREED',
    ]);
    expect(await waiting(roadBoss)).not.toContain(id);
    expect((await disputed()).map((item) => item.id)).not.toContain(id);
    // Staff find it in the timeline, and the citizen does not.
    const events = async (who: Person) =>
      (
        (await get(who, `/grievances/${id}/timeline`).expect(200))
          .body as TimelineEntry[]
      ).map(({ event }) => event);
    expect(await events(waterBoss)).toContain('ORDER_SETTLED');
    expect(await events(citizen)).not.toContain('ORDER_SETTLED');
  });

  it('lets the senior officer decide after an objection, for good', async () => {
    const all = await split();
    const { id, road } = all;
    const { round } = await planOf(roadBoss, id);
    // Without a reason nobody could decide.
    await post(roadBoss, `/grievances/${id}/plan/answers`, {
      round,
      agree: false,
    }).expect(400);
    await answer(
      roadBoss,
      id,
      round,
      'The road is closed to ambulances',
    ).expect(204);
    expect(await told('plan.disputed', id, senior)).toBe(1);
    expect((await disputed()).find((item) => item.id === id)).toMatchObject({
      attentionReason: PLAN_DISPUTE_REASON,
    });
    expect((await planOf(senior, id)).departments).toContainEqual(
      expect.objectContaining({
        answer: 'OBJECTED',
        reason: 'The road is closed to ambulances',
      }),
    );
    await answer(lightBoss, id, round).expect(409);
    const wanted = {
      round,
      tasks: order(all, { 'Repair the road': { priority: 'HIGH' } }),
    };
    await change(waterBoss, id, wanted).expect(409);
    await change(senior, id, wanted).expect(400);
    await change(senior, id, {
      ...wanted,
      reason: 'Ambulances need this road',
    }).expect(204);

    const decided = await planOf(waterBoss, id);
    expect(decided).toMatchObject({
      status: 'DECIDED',
      canChange: false,
      decision: { reason: 'Ambulances need this road' },
    });
    const tasks = await tasksOf(senior, id);
    expect(tasks.find((task) => task.id === road.id)!.priority).toBe('HIGH');
    expect(await told('plan.decided', id)).toBe(3);
    expect((await disputed()).map((item) => item.id)).not.toContain(id);
    await change(waterBoss, id, { ...wanted, round: decided.round }).expect(
      409,
    );
    await http()
      .put(`${API}/tasks/${road.id}/dependencies`)
      .set('Cookie', waterBoss.cookie)
      .send({ dependsOn: [] })
      .expect(409);
  });

  it.each([
    ['a normal case', 'HIGH', PLAN_ANSWER_MS],
    ['a very urgent task', 'CRITICAL', URGENT_PLAN_ANSWER_MS],
  ])('goes to the senior officer in time: %s', async (_, light, time) => {
    const { id } = await split(light);
    const { endsAt } = await planOf(roadBoss, id);
    const left = new Date(endsAt).getTime() - Date.now();
    expect(left).toBeGreaterThan(time - 60_000);
    expect(left).toBeLessThanOrEqual(time);

    const checks = ctx.app.get(DeadlineChecksService);
    await checks.run();
    expect((await planOf(roadBoss, id)).status).toBe('OPEN');
    await ctx.app.get(ClockService).set(new Date(endsAt));
    const { round } = await planOf(roadBoss, id);
    await answer(roadBoss, id, round).expect(409);
    await checks.run();
    await checks.run();
    expect((await planOf(roadBoss, id)).status).toBe('DISPUTED');
    expect(await told('plan.disputed', id, senior)).toBe(1);
  });

  it('asks again after another order, without more time', async () => {
    const all = await split();
    const { id, pipe } = all;
    const first = await planOf(roadBoss, id);
    await answer(roadBoss, id, first.round).expect(204);
    await change(roadBoss, id, {
      round: first.round,
      tasks: order(all),
    }).expect(403);
    // The road becomes very urgent, and so does the pipe that it waits for.
    await change(waterBoss, id, {
      round: first.round,
      tasks: order(all, { 'Repair the road': { priority: 'CRITICAL' } }),
    }).expect(204);
    expect(
      (await tasksOf(water, id)).find((task) => task.id === pipe.id)!.priority,
    ).toBe('CRITICAL');

    const second = await planOf(roadBoss, id);
    expect(second.round).toBe(first.round + 1);
    expect(second.canAnswer).toBe(true);
    expect(new Date(second.endsAt).getTime()).toBeLessThan(
      new Date(first.endsAt).getTime(),
    );
    await answer(roadBoss, id, first.round).expect(409);
  });

  it('refuses an order that cannot work', async () => {
    const all = await split();
    const { id, pipe, road, light } = all;
    const { round } = await planOf(waterBoss, id);
    await change(waterBoss, id, {
      round,
      tasks: order(all, { [pipe.title]: { dependsOn: [road.id] } }),
    }).expect(400);
    await change(waterBoss, id, {
      round,
      tasks: order(all).slice(1),
    }).expect(409);
    await post(lightBoss, `/tasks/${light.id}/start`).expect(200);
    await change(waterBoss, id, {
      round,
      tasks: order(all, {
        'Secure the streetlight': { dependsOn: [pipe.id] },
      }),
    }).expect(409);
    // Nothing of a refused order stays.
    expect((await planOf(waterBoss, id)).round).toBe(round);
  });

  it('counts two answers of one department at the same moment once', async () => {
    const { id } = await split();
    const { round } = await planOf(roadBoss, id);
    const results = await Promise.all([
      answer(roadBoss, id, round),
      answer(roadBoss, id, round, 'I do not agree'),
    ]);
    expect(
      results.map(({ status }) => status).toSorted((a, b) => a - b),
    ).toEqual([204, 409]);
  });

  it('lets the departments and the senior officer talk', async () => {
    const { id } = await split();
    const key = randomUUID();
    await write(roadBoss, id, 'Can we fill the hole first?', key).expect(204);
    await write(roadBoss, id, 'Can we fill the hole first?', key).expect(204);
    expect(await told('plan.message', id, roadBoss)).toBe(0);
    expect(await told('plan.message', id, waterBoss)).toBe(1);
    expect(await told('plan.message', id, senior)).toBe(0);
    await write(senior, id, 'Only with a barrier').expect(204);
    await write(water, id, 'The barrier is there').expect(204);
    // Whoever joined the talk hears about the answer.
    expect(await told('plan.message', id, senior)).toBe(1);

    const { messages } = await planOf(lightBoss, id);
    expect(messages.map(({ text }) => text)).toEqual([
      'Can we fill the hole first?',
      'Only with a barrier',
      'The barrier is there',
    ]);
    expect(messages[1]).toMatchObject({
      author: { role: 'SENIOR_OFFICER' },
      department: null,
    });
    await write(admin, id, 'Hello').expect(403);
    await write(citizen, id, 'Hello').expect(403);
    // An admin follows the case, but not the words on a protected one.
    expect((await planOf(admin, id)).messages).toHaveLength(3);
    await ctx.prisma.grievance.update({
      where: { id },
      data: { identityHiding: true },
    });
    expect((await planOf(admin, id)).messages).toEqual([]);
    const outsider = await signedIn(ctx.app, 'SUPERVISOR', 'D001');
    if (outsider.user.departmentId !== roadBoss.user.departmentId) {
      await get(outsider, `/grievances/${id}/plan`).expect(404);
    }
  });

  it('lists very urgent tasks before earlier deadlines, also page by page', async () => {
    const { light } = await split('CRITICAL');
    await ctx.prisma.departmentTask.update({
      where: { id: light.id },
      data: { dueAt: new Date(Date.now() + 90 * 86_400_000) },
    });
    const page = async (query: string) =>
      (await get(lightBoss, `/tasks?${query}`).expect(200))
        .body as Page<DepartmentTask>;
    const { items } = await page('limit=100');
    const ranks = items.map(({ priority }) => priority === 'CRITICAL');
    expect(ranks).toContain(false);
    expect(ranks.indexOf(false)).toBe(ranks.lastIndexOf(true) + 1);

    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const next: Page<DepartmentTask> = await page(
        `limit=1${cursor ? `&cursor=${cursor}` : ''}`,
      );
      seen.push(...next.items.map(({ id }) => id));
      cursor = next.nextCursor;
    } while (cursor);
    expect(seen).toEqual(items.map(({ id }) => id));
  });
});
