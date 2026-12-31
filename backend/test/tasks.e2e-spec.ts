import type {
  CaseDetail,
  CaseSummary,
  CaseTasks,
  DepartmentTask,
  Page,
  SeniorOfficerOverview,
  TimelineEntry,
} from '@hackfusion/shared';
import request from 'supertest';
import { ClockService } from '../src/modules/clock/services/clock.service.js';
import { DeadlineChecksService } from '../src/modules/cases/services/deadline-checks.service.js';
import { PolicyImportService } from '../src/modules/policy/services/policy-import.service.js';
import { createTestApp } from './create-app.js';
import { policyFiles, v1 } from './policy-fixtures.js';
import { resetDatabase } from './reset-database.js';
import { signedIn } from './staff-session.js';
import { submitCase } from './submitted-case.js';

const API = '/api/v1';
type Person = Awaited<ReturnType<typeof signedIn>>;

// A burst pipe (C003) also damages the road (C001) and a streetlight.
describe('One case across departments (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let lightCategory: string;
  let citizen: Person, water: Person, waterBoss: Person;
  let road: Person, roadBoss: Person, light: Person, senior: Person;
  const http = () => request(ctx.app.getHttpServer());

  const post = (who: Person, path: string, body: object = {}) =>
    http().post(`${API}${path}`).set('Cookie', who.cookie).send(body);
  const tasksOf = async (who: Person, caseId: string) => {
    const response = await http()
      .get(`${API}/grievances/${caseId}/tasks`)
      .set('Cookie', who.cookie)
      .expect(200);
    return response.body as CaseTasks;
  };
  const named = ({ tasks }: CaseTasks, title: string) =>
    tasks.find((task) => task.title === title)!;
  const told = (topic: string, grievanceId: string) =>
    ctx.prisma.notification.count({
      where: { topic, grievanceId, recipientId: citizen.user.id },
    });
  const overview = async () => {
    const response = await http()
      .get(`${API}/senior-officer/overview`)
      .set('Cookie', senior.cookie)
      .expect(200);
    return response.body as SeniorOfficerOverview;
  };

  async function burstPipe() {
    const { id } = await submitCase(ctx.app, {
      citizenId: citizen.user.id,
      categoryId: 'C003',
      taluka: 'Nanded',
      submittedAt: new Date(),
    });
    const [pipe] = (await tasksOf(water, id)).tasks;
    return { id, pipe };
  }
  async function split() {
    const { id, pipe } = await burstPipe();
    const response = await post(waterBoss, `/grievances/${id}/tasks`, {
      tasks: [
        { categoryId: 'C001', title: 'Repair the road', dependsOn: [pipe.id] },
        { categoryId: lightCategory, title: 'Inspect the streetlight' },
      ],
    }).expect(201);
    const all = response.body as CaseTasks;
    return {
      id,
      pipe,
      roadTask: named(all, 'Repair the road'),
      lightTask: named(all, 'Inspect the streetlight'),
    };
  }
  /** Requests a transfer and has the sending supervisor approve it. */
  async function move(who: Person, boss: Person, taskId: string, to: string) {
    const requested = await post(who, `/tasks/${taskId}/transfers`, {
      toDepartmentId: to,
      reason: 'Not our work',
    }).expect(201);
    const transfer = (requested.body as DepartmentTask).transfers.at(-1)!;
    return post(boss, `/transfers/${transfer.id}/review`, {
      approve: true,
      note: 'Agreed, please take it',
    }).expect(200);
  }

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    const policy = ctx.app.get(PolicyImportService);
    await policy.import('V1', v1, null);
    await policy.import('V2', policyFiles('V2'), null);
    lightCategory = (
      await ctx.prisma.grievanceCategory.findFirstOrThrow({
        where: { responsibleDepartmentId: 'D005', active: true },
        orderBy: { id: 'asc' },
      })
    ).id;
    const app = ctx.app;
    citizen = await signedIn(app, 'CITIZEN');
    water = await signedIn(app, 'OFFICER', 'D022');
    waterBoss = await signedIn(app, 'SUPERVISOR', 'D022');
    road = await signedIn(app, 'OFFICER', 'D021');
    roadBoss = await signedIn(app, 'SUPERVISOR', 'D021');
    light = await signedIn(app, 'OFFICER', 'D005');
    senior = await signedIn(app, 'SENIOR_OFFICER');
  });
  afterAll(() => ctx.app.close());

  it('lets the citizen follow every department by name', async () => {
    const { id, pipe, lightTask } = await split();
    const seen = async () => {
      const [detail, timeline] = await Promise.all(
        ['', '/timeline'].map((path) =>
          http()
            .get(`${API}/grievances/${id}${path}`)
            .set('Cookie', citizen.cookie)
            .expect(200),
        ),
      );
      return {
        progress: Object.fromEntries(
          (detail.body as CaseDetail).departments.map((d) => [
            d.id,
            `${d.progress}${d.lead ? ' lead' : ''}`,
          ]),
        ),
        events: (timeline.body as TimelineEntry[]).map(
          ({ event, department }) => `${event} ${department?.id}`,
        ),
      };
    };
    expect((await seen()).progress).toEqual({
      D022: 'NOT_STARTED lead',
      D021: 'WAITING',
      D005: 'NOT_STARTED',
    });
    expect(await told('case.department-added', id)).toBe(2);

    await post(light, `/tasks/${lightTask.id}/start`).expect(200);
    await post(light, `/tasks/${lightTask.id}/complete`, {
      note: 'The light works again',
    }).expect(200);
    await post(water, `/tasks/${pipe.id}/start`).expect(200);
    const { progress, events } = await seen();
    expect(progress).toEqual({
      D022: 'IN_PROGRESS lead',
      D021: 'WAITING',
      D005: 'DONE',
    });
    expect(events).toEqual([
      'DEPARTMENT_ADDED D021',
      'DEPARTMENT_ADDED D005',
      'DEADLINE_CHANGED D022',
      'DEPARTMENT_STARTED D005',
      'DEPARTMENT_FINISHED D005',
      'DEPARTMENT_STARTED D022',
    ]);
    expect(await told('case.started', id)).toBe(2);
    expect(await told('case.department-finished', id)).toBe(1);
    const inbox = await http()
      .get(`${API}/notifications`)
      .set('Cookie', citizen.cookie)
      .expect(200);
    const { name } = await ctx.prisma.department.findUniqueOrThrow({
      where: { id: 'D005' },
    });
    expect(JSON.stringify(inbox.body)).toContain(`${name} finished its part`);
  });

  it('names every department in the list of cases, the lead first', async () => {
    const { id } = await split();
    const { id: alone } = await burstPipe();
    const response = await http()
      .get(`${API}/grievances`)
      .query({ filter: 'open', limit: 50 })
      .set('Cookie', senior.cookie)
      .expect(200);
    const { items } = response.body as Page<CaseSummary>;
    const listed = (caseId: string) =>
      items
        .find((item) => item.id === caseId)
        ?.departments.map((department) => department.id);
    const [lead, ...others] = listed(id)!;
    expect(lead).toBe('D022');
    expect(others.sort()).toEqual(['D005', 'D021']);
    expect(listed(alone)).toEqual(['D022']);
  });

  it('gives each department its own owner, deadline and status', async () => {
    const { id, pipe, roadTask, lightTask } = await split();
    expect(pipe).toMatchObject({
      primary: true,
      department: { id: 'D022' },
      responsible: { id: water.user.id },
    });
    expect(roadTask).toMatchObject({
      department: { id: 'D021' },
      responsible: { id: road.user.id },
      canStart: false,
      waitingOn: [{ id: pipe.id }],
    });
    expect(lightTask).toMatchObject({
      department: { id: 'D005' },
      responsible: { id: light.user.id },
      canStart: true,
    });
    expect(
      await ctx.prisma.workOrder.count({ where: { grievanceId: id } }),
    ).toBe(3);
  });

  it('promises the date of the slowest department, and still watches the lead', async () => {
    const clock = ctx.app.get(ClockService);
    const after = (iso: string) => new Date(new Date(iso).getTime() + 60_000);
    const level = async (id: string) => {
      await ctx.app.get(DeadlineChecksService).run();
      const item = await ctx.prisma.grievance.findUniqueOrThrow({
        where: { id },
      });
      return item.escalationLevel;
    };
    const [late, onTime] = [await split(), await split()];
    const last = [late.roadTask, late.lightTask].map((t) => t.dueAt).sort()[1];
    expect(last > late.pipe.dueAt).toBe(true);
    const seen = await http()
      .get(`${API}/grievances/${late.id}`)
      .set('Cookie', citizen.cookie)
      .expect(200);
    expect((seen.body as CaseDetail).dueAt).toBe(last);
    expect(await told('case.deadline', late.id)).toBe(1);

    await post(water, `/tasks/${onTime.pipe.id}/start`).expect(200);
    await post(water, `/tasks/${onTime.pipe.id}/complete`, {
      note: 'Pipe section replaced',
    }).expect(200);
    try {
      await clock.set(after(late.pipe.dueAt));
      expect(await level(late.id)).toBe('SUPERVISOR');
      expect(await level(onTime.id)).toBe('OFFICER');
      await clock.set(after(last));
      expect(await level(onTime.id)).toBe('SUPERVISOR');
    } finally {
      await clock.set(null);
    }
  });

  it('makes the officer who starts an unclaimed case its officer', async () => {
    const { id, pipe } = await burstPipe();
    const unclaimed = { data: { assigneeId: null } };
    await ctx.prisma.departmentTask.update({
      where: { id: pipe.id },
      ...unclaimed,
    });
    await ctx.prisma.grievance.update({ where: { id }, ...unclaimed });

    await post(water, `/tasks/${pipe.id}/start`).expect(200);

    const response = await http()
      .get(`${API}/grievances/${id}`)
      .set('Cookie', water.cookie)
      .expect(200);
    expect((response.body as CaseDetail).staff?.officer?.id).toBe(
      water.user.id,
    );
  });

  it('blocks the road until the pipe is fixed, while the light goes ahead', async () => {
    const { id, pipe, roadTask, lightTask } = await split();
    const early = await post(road, `/tasks/${roadTask.id}/start`).expect(409);
    expect((early.body as { message: string }).message).toMatch(/^Wait for: /);
    await post(light, `/tasks/${lightTask.id}/start`).expect(200);
    expect(await told('case.started', id)).toBe(1);

    await post(water, `/tasks/${pipe.id}/start`).expect(200);
    await post(water, `/tasks/${pipe.id}/complete`, {
      note: 'Pipe section replaced',
    }).expect(200);
    const midway = await tasksOf(road, id);
    expect(named(midway, 'Repair the road').canStart).toBe(true);
    expect(midway.allRequiredComplete).toBe(false);
    expect(
      await ctx.prisma.notification.count({
        where: {
          recipientId: road.user.id,
          topic: 'task.ready',
          grievanceId: id,
        },
      }),
    ).toBe(1);

    await post(road, `/tasks/${roadTask.id}/start`).expect(200);
    for (const [who, task] of [
      [road, roadTask],
      [light, lightTask],
    ] as const) {
      await post(who, `/tasks/${task.id}/complete`, {
        note: 'Work done',
      }).expect(200);
    }
    expect((await tasksOf(road, id)).allRequiredComplete).toBe(true);
  });

  it('refuses tasks that wait for each other', async () => {
    const { id, pipe, roadTask } = await split();
    await http()
      .put(`${API}/tasks/${pipe.id}/dependencies`)
      .set('Cookie', waterBoss.cookie)
      .send({ dependsOn: [roadTask.id] })
      .expect(400);
    await post(waterBoss, `/grievances/${id}/tasks`, {
      tasks: [
        { ref: 'a', categoryId: 'C001', title: 'Task A', dependsOn: ['b'] },
        { ref: 'b', categoryId: 'C001', title: 'Task B', dependsOn: ['a'] },
      ],
    }).expect(400);
    expect((await tasksOf(water, id)).tasks).toHaveLength(3);
  });

  it('stops A → B → A and hands it to the senior officer, who decides', async () => {
    const { id, pipe } = await burstPipe();
    await move(water, waterBoss, pipe.id, 'D021');
    expect(await told('case.moved', id)).toBe(1);
    const stopped = await post(road, `/tasks/${pipe.id}/transfers`, {
      toDepartmentId: 'D022',
      reason: 'Not our work either',
    }).expect(201);
    expect(stopped.body).toMatchObject({
      loopStopped: true,
      canStart: false,
      department: { id: 'D021' },
      responsible: { id: senior.user.id, role: 'SENIOR_OFFICER' },
      transfers: [{ status: 'APPROVED' }, { status: 'STOPPED_LOOP' }],
    });
    await post(road, `/tasks/${pipe.id}/start`).expect(409);
    await post(road, `/tasks/${pipe.id}/transfers`, {
      toDepartmentId: 'D001',
      reason: 'Try someone else',
    }).expect(409);
    expect((await overview()).stoppedTransfers.map((t) => t.id)).toEqual([
      pipe.id,
    ]);
    expect(
      await ctx.prisma.escalationAlert.count({
        where: { grievanceId: id, kind: 'HANDOFF_LOOP', resolvedAt: null },
      }),
    ).toBe(1);

    const decision = { departmentId: 'D022', reason: 'This is a water main' };
    await post(roadBoss, `/tasks/${pipe.id}/decide-loop`, decision).expect(403);
    const decided = await post(
      senior,
      `/tasks/${pipe.id}/decide-loop`,
      decision,
    ).expect(200);
    expect(decided.body).toMatchObject({
      loopStopped: false,
      department: { id: 'D022' },
      responsible: { id: water.user.id },
    });
    expect((decided.body as DepartmentTask).transfers).toHaveLength(3);
    expect((await overview()).stoppedTransfers).toEqual([]);
    expect(
      await ctx.prisma.escalationAlert.count({
        where: { grievanceId: id, resolvedAt: null },
      }),
    ).toBe(0);
    await post(water, `/tasks/${pipe.id}/start`).expect(200);
  });

  it('allows a return after real progress', async () => {
    const { pipe } = await burstPipe();
    await move(water, waterBoss, pipe.id, 'D021');
    await post(road, `/tasks/${pipe.id}/start`).expect(200);
    await post(road, `/tasks/${pipe.id}/progress`, {
      note: 'Road opened, pipe is exposed',
    }).expect(200);
    const response = await move(road, roadBoss, pipe.id, 'D022');
    expect(response.body).toMatchObject({
      loopStopped: false,
      department: { id: 'D022' },
    });
  });

  it('shows each person only what their role allows', async () => {
    const { id, pipe, roadTask } = await split();
    const stranger = await signedIn(ctx.app, 'CITIZEN');
    const outsider = await signedIn(ctx.app, 'OFFICER', 'D010');
    for (const who of [stranger, outsider]) {
      await http()
        .get(`${API}/grievances/${id}/tasks`)
        .set('Cookie', who.cookie)
        .expect(404);
    }
    const own = await tasksOf(citizen, id);
    expect(own.tasks).toHaveLength(3);
    expect(own.tasks.every((t) => !t.responsible && !t.transfers.length)).toBe(
      true,
    );
    // The road team can see the case but cannot work on the water task or split the case.
    await post(road, `/tasks/${pipe.id}/start`).expect(403);
    await post(roadBoss, `/grievances/${id}/tasks`, {
      tasks: [{ categoryId: 'C001', title: 'More road work' }],
    }).expect(403);
    await post(citizen, `/tasks/${roadTask.id}/start`).expect(403);
    await http()
      .get(`${API}/senior-officer/overview`)
      .set('Cookie', waterBoss.cookie)
      .expect(403);

    const queue = await http()
      .get(`${API}/tasks`)
      .set('Cookie', road.cookie)
      .expect(200);
    const items = (queue.body as { items: DepartmentTask[] }).items;
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((task) => task.department.id === 'D021')).toBe(true);
  });

  // Last, because it changes the active policy for every later case.
  it('moves only the affected task when the policy changes', async () => {
    const { id, pipe, roadTask, lightTask } = await split();
    await post(water, `/tasks/${pipe.id}/start`).expect(200);
    await ctx.app
      .get(PolicyImportService)
      .import('V3', policyFiles('V3'), null);

    // V3 adds a local rule that gives water leaks in Nanded to D002, with one day to act.
    const { tasks } = await tasksOf(road, id);
    const find = (taskId: string) => tasks.find((task) => task.id === taskId)!;
    expect(find(pipe.id)).toMatchObject({
      department: { id: 'D002' },
      status: 'PENDING',
    });
    expect(find(roadTask.id)).toMatchObject({
      department: { id: 'D021' },
      waitingOn: [{ id: pipe.id }],
    });
    expect(find(lightTask.id).department.id).toBe('D005');
    const orders = await ctx.prisma.workOrder.findMany({
      where: { grievanceId: id, kind: 'TRANSFER' },
    });
    expect(orders).toMatchObject([{ taskId: pipe.id, departmentId: 'D002' }]);
    expect(await told('case.moved', id)).toBe(1);
  });
});
