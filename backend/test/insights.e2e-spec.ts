import type {
  AuditEntry,
  CaseDetail,
  CaseSummary,
  CategorySettings,
  DepartmentTask,
  DuplicateMatch,
  GroupFinished,
  Hotspot,
  HotspotCheck,
  Incident,
  IntegrationStatus,
  MapResult,
  OfficerWorkload,
  Page,
  PerformanceReport,
} from '@hackfusion/shared';
import request from 'supertest';
import { SESSION_COOKIE } from '../src/constants/auth.js';
import { SessionsService } from '../src/modules/auth/services/sessions.service.js';
import { PolicyImportService } from '../src/modules/policy/services/policy-import.service.js';
import { createTestApp } from './create-app.js';
import { v1 } from './policy-fixtures.js';
import { resetDatabase } from './reset-database.js';
import { signedIn } from './staff-session.js';
import { submitCase } from './submitted-case.js';

const API = '/api/v1';
const DAY = 86_400_000;
type Person = Awaited<ReturnType<typeof signedIn>>;

describe('Incidents, hotspots and insights (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let water: Person, waterBoss: Person, other: Person;
  let senior: Person, admin: Person;
  let nextHistory = 0;
  const http = () => request(ctx.app.getHttpServer());
  const get = (who: Person, path: string, query: object = {}) =>
    http().get(`${API}${path}`).query(query).set('Cookie', who.cookie);
  const read = async <T>(who: Person, path: string, query: object = {}) =>
    (await get(who, path, query).expect(200)).body as T;
  const post = (who: Person, path: string, body: object = {}) =>
    http().post(`${API}${path}`).set('Cookie', who.cookie).send(body);
  const ago = (days: number) => new Date(Date.now() - days * DAY);

  const report = async (
    place: { taluka: string; locality: string },
    daysAgo = 0,
    categoryId = 'C003',
  ) => {
    const reporter = await signedIn(ctx.app, 'CITIZEN');
    const { id } = await submitCase(ctx.app, {
      citizenId: reporter.user.id,
      categoryId,
      taluka: place.taluka,
      submittedAt: ago(daysAgo),
    });
    await ctx.prisma.grievance.update({
      where: { id },
      data: {
        locality: place.locality,
        description: 'Water leaks here. Call 9876543210.',
      },
    });
    return id;
  };
  const match = async (a: string, b: string) => {
    const [sourceId, candidateId] = [a, b].sort();
    await ctx.prisma.duplicateMatch.create({
      data: {
        sourceId,
        candidateId,
        semanticScore: 0.9,
        locationScore: 1,
        timeDifferenceMinutes: 10,
        combinedScore: 0.93,
        rationale: 'Meaning 90%',
      },
    });
    return { sourceId, candidateId };
  };
  const told = (topic: string, ids: string[]) =>
    ctx.prisma.notification.count({
      where: { topic, grievanceId: { in: ids } },
    });
  const past = (
    place: { taluka: string; locality: string },
    reported: Date,
    repaired: Date | null,
    category = 'Water Supply',
    categoryId = 'C003',
  ) =>
    ctx.prisma.historicalGrievance.create({
      data: {
        id: `GRV-T${nextHistory++}`,
        complaintText: 'x',
        categoryId,
        category,
        subcategory: 'x',
        departmentId: 'D002',
        ...place,
        submittedOn: reported,
        resolvedOn: repaired,
        status: repaired ? 'Closed' : 'In Progress',
        priority: 'HIGH',
        slaDays: 3,
        sensitive: false,
        identityHiding: false,
        aiAutoClosed: false,
      },
    });

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    await ctx.app.get(PolicyImportService).import('V1', v1, null);
    water = await signedIn(ctx.app, 'OFFICER', 'D002');
    waterBoss = await signedIn(ctx.app, 'SUPERVISOR', 'D002');
    other = await signedIn(ctx.app, 'OFFICER', 'D010');
    senior = await signedIn(ctx.app, 'SENIOR_OFFICER');
    admin = await signedIn(ctx.app, 'ADMIN');
  });
  afterAll(() => ctx.app.close());

  describe('related reports', () => {
    const place = { taluka: 'Loha', locality: 'Main Street' };

    it('groups three reports into one incident and keeps every reference', async () => {
      const ids = [
        await report(place),
        await report(place),
        await report(place),
      ];
      const first = await match(ids[0], ids[1]);
      const second = await match(ids[1], ids[2]);
      expect(await read(other, '/duplicate-matches')).toEqual([]);
      const matches = await read<DuplicateMatch[]>(water, '/duplicate-matches');
      expect(matches[0]).toMatchObject({
        likeness: expect.any(Number) as number,
        samePlace: true,
      });
      const listed = JSON.stringify(matches);
      expect(listed).toContain('[number removed]');
      expect(listed).not.toContain('9876543210');
      await post(other, '/duplicate-matches/confirm', first).expect(404);

      await post(water, '/duplicate-matches/confirm', first).expect(200);
      await post(water, '/duplicate-matches/confirm', first).expect(409);
      const joined = await post(
        water,
        '/duplicate-matches/confirm',
        second,
      ).expect(200);
      const incident = joined.body as Incident;
      expect(incident.reports).toHaveLength(3);
      // One message each, although the middle report was in both matches.
      expect(await told('case.grouped', ids)).toBe(3);
      expect(new Set(incident.reports.map((r) => r.reference)).size).toBe(3);

      const { areas } = await read<MapResult>(water, '/map/areas', {
        taluka: 'Loha',
      });
      expect(areas).toMatchObject([{ reports: 3, incidents: 1 }]);

      await http()
        .delete(`${API}/incidents/${incident.id}/reports/${ids[0]}`)
        .set('Cookie', water.cookie)
        .expect(204);
      expect(await told('case.ungrouped', ids)).toBe(1);
      expect(
        (await read<Incident>(water, `/incidents/${incident.id}`)).reports,
      ).toHaveLength(2);
    });

    it('merges two groups, and leaves a dismissed pair apart', async () => {
      const spot = { taluka: 'Umri', locality: 'Market' };
      const ids = await Promise.all([1, 2, 3, 4].map(() => report(spot)));
      for (const pair of [
        await match(ids[0], ids[1]),
        await match(ids[2], ids[3]),
        await match(ids[1], ids[2]),
      ]) {
        await post(water, '/duplicate-matches/confirm', pair).expect(200);
      }
      const members = await ctx.prisma.grievance.findMany({
        where: { id: { in: ids } },
      });
      expect(new Set(members.map((m) => m.incidentId)).size).toBe(1);
      expect(
        await ctx.prisma.incident.count({ where: { taluka: 'Umri' } }),
      ).toBe(1);
      expect(await told('case.grouped', ids)).toBe(4);

      const [a, b] = [await report(spot), await report(spot)];
      const pair = await match(a, b);
      await post(water, '/duplicate-matches/dismiss', pair).expect(204);
      const apart = await ctx.prisma.grievance.findMany({
        where: { id: { in: [a, b] } },
      });
      expect(apart.every((item) => item.incidentId === null)).toBe(true);
    });

    describe('finishing a group', () => {
      const spot = { taluka: 'Hadgaon', locality: 'Bus Stand' };
      const fix = { description: 'The broken pipe was replaced.' };
      const linked = async (count: number) => {
        const ids: string[] = [];
        for (let n = 0; n < count; n++) ids.push(await report(spot));
        for (const id of ids.slice(1)) {
          const pair = await match(ids[0], id);
          await post(water, '/duplicate-matches/confirm', pair).expect(200);
        }
        const { incidentId } = await ctx.prisma.grievance.findUniqueOrThrow({
          where: { id: ids[0] },
        });
        return { ids, incidentId: incidentId! };
      };
      const statusOf = async (id: string) =>
        (await ctx.prisma.grievance.findUniqueOrThrow({ where: { id } }))
          .status;

      it('counts waiting matches for the people who can decide them', async () => {
        const before = await read<{ count: number }>(
          water,
          '/duplicate-matches/count',
        );
        await match(await report(spot), await report(spot));
        const counts = await Promise.all(
          [water, other].map((who) =>
            read<{ count: number }>(who, '/duplicate-matches/count'),
          ),
        );
        expect(counts).toEqual([{ count: before.count + 1 }, { count: 0 }]);
        await get(admin, '/duplicate-matches/count').expect(403);
      });

      it('tells staff how many people reported it, and citizens nothing', async () => {
        const { ids, incidentId } = await linked(3);
        const group = { id: incidentId, reports: 3 };
        const cases = await read<Page<CaseSummary>>(waterBoss, '/grievances', {
          taluka: spot.taluka,
        });
        expect(cases.items.find(({ id }) => id === ids[0])?.group).toEqual(
          group,
        );
        const tasks = await read<Page<DepartmentTask>>(waterBoss, '/tasks', {
          limit: 100,
        });
        const task = tasks.items.find((item) => item.grievanceId === ids[1]);
        expect(task?.case.group).toEqual(group);

        const { identity } = await ctx.prisma.grievance.findUniqueOrThrow({
          where: { id: ids[0] },
          select: { identity: { select: { conversation: true } } },
        });
        const citizen = await ctx.prisma.user.findUniqueOrThrow({
          where: { id: identity!.conversation.citizenId! },
        });
        const { token } = await ctx.app.get(SessionsService).create(citizen);
        const own = await http()
          .get(`${API}/grievances/${ids[0]}`)
          .set('Cookie', `${SESSION_COOKIE}=${token}`)
          .expect(200);
        expect((own.body as CaseDetail).group).toBeNull();
      });

      it('reports one fix for every case, and leaves each citizen their own answer', async () => {
        const { ids, incidentId } = await linked(3);
        const path = `/incidents/${incidentId}/finish`;
        await post(other, path, fix).expect(404);
        await post(admin, path, fix).expect(403);
        await post(waterBoss, path, { description: 'Done' }).expect(400);

        const done = (await post(waterBoss, path, fix).expect(200))
          .body as GroupFinished;
        expect(done.finished.map(({ id }) => id)).toEqual(ids);
        expect(done.open).toEqual([]);
        expect(await Promise.all(ids.map(statusOf))).toEqual(
          ids.map(() => 'RESOLVED'),
        );
        expect(await told('case.resolved', ids)).toBe(3);
        expect(
          await ctx.prisma.resolution.count({
            where: { grievanceId: { in: ids }, response: null },
          }),
        ).toBe(3);
        await post(waterBoss, path, fix).expect(409);
      });

      it('leaves protected cases, unfinished work and cases of a colleague open', async () => {
        const { ids, incidentId } = await linked(5);
        const [plain, hidden, photos, shared, colleague] = ids;
        const change = (id: string, data: object) =>
          ctx.prisma.grievance.update({ where: { id }, data });
        await change(hidden, { sensitive: true });
        await change(photos, { evidenceMode: 'BEFORE_AFTER' });
        await change(colleague, { departmentId: 'D010', assigneeId: null });
        const task = await ctx.prisma.departmentTask.findFirstOrThrow({
          where: { grievanceId: shared },
        });
        await ctx.prisma.departmentTask.create({
          data: {
            grievanceId: shared,
            departmentId: 'D010',
            categoryId: task.categoryId,
            title: 'Close the road',
            slaDays: task.slaDays,
            dueAt: task.dueAt,
          },
        });

        const { finished, open } = (
          await post(waterBoss, `/incidents/${incidentId}/finish`, fix).expect(
            200,
          )
        ).body as GroupFinished;
        expect(finished.map(({ id }) => id)).toEqual([plain]);
        expect(
          Object.fromEntries(open.map(({ id, reason }) => [id, reason])),
        ).toEqual({
          [hidden]: 'PROTECTED',
          [photos]: 'PHOTOS',
          [shared]: 'TASKS',
          [colleague]: 'NOT_YOURS',
        });
        expect(await statusOf(hidden)).toBe('ASSIGNED');
        expect(await statusOf(colleague)).toBe('ASSIGNED');
        expect(await told('case.resolved', ids)).toBe(1);
      });
    });
  });

  describe('hotspots', () => {
    const once = { taluka: 'Kinwat', locality: 'Station Road' };
    const again = { taluka: 'Kinwat', locality: 'Shivaji Chowk' };

    it('calls only separate problems recurring, and cites them', async () => {
      for (let n = 0; n < 5; n++) await past(once, ago(100 - n), ago(90));
      await past(again, ago(400), ago(395));
      await past(
        { ...again, locality: 'shivaji-chowk' },
        ago(250),
        ago(245),
        'Roads and Infrastructure',
        'C001',
      );
      const live = await report(again, 5);

      const check = (locality: string) =>
        read<HotspotCheck>(water, '/hotspots/check', {
          taluka: 'Kinwat',
          locality,
          problemGroup: 'underground',
        });
      expect(await check('Station Road')).toMatchObject({
        recurring: false,
        reason: expect.stringMatching(/^All 5 reports/) as unknown,
      });
      const recurring = await check('Shivaji Chowk');
      expect(recurring.recurring).toBe(true);
      expect(recurring.occurrences).toHaveLength(3);

      await post(water, '/hotspots/scan').expect(403);
      const scan = () => post(senior, '/hotspots/scan').expect(200);
      expect((await scan()).body).toEqual({ proposed: 1 });
      expect((await scan()).body).toEqual({ proposed: 0 });
      const [found, ...rest] = await read<Hotspot[]>(senior, '/hotspots');
      expect(rest).toEqual([]);
      const { reference } = await ctx.prisma.grievance.findUniqueOrThrow({
        where: { id: live },
      });
      expect(found.cases.map((item) => item.occurrence)).toEqual([1, 2, 3]);
      expect(found.cases[2].reference).toBe(reference);
      expect(found.uncertainty).toMatch(/not proof/);
      expect(found.proposedInspection).toMatch(/^Inspect/);
      expect(
        await ctx.prisma.notification.count({
          where: { recipientId: senior.user.id, topic: 'hotspots.found' },
        }),
      ).toBe(1);

      // A reviewed place comes back only with a new occurrence.
      const decide = (who: Person) =>
        post(who, `/hotspots/${found.id}/decide`, {
          approve: true,
          note: 'Inspect next week',
        });
      await decide(water).expect(403);
      await decide(waterBoss).expect(200);
      await decide(senior).expect(409);
      expect((await scan()).body).toEqual({ proposed: 0 });
    });
  });

  describe('map', () => {
    it('hides small numbers and localities from citizens, and never places protected cases', async () => {
      const spot = { taluka: 'Mahur', locality: 'Hill Road' };
      await report(spot);
      await report(spot);
      const secret = await report(spot, 0, 'C017');
      const citizen = await signedIn(ctx.app, 'CITIZEN');
      const query = { taluka: 'Mahur' };
      expect(await read(citizen, '/map/areas', query)).toMatchObject({
        areas: [],
        protectedCases: null,
      });
      await report(spot);
      const seen = await read<MapResult>(citizen, '/map/areas', query);
      expect(seen.areas).toMatchObject([
        { locality: null, incidents: 3, overdueIncidents: null },
      ]);
      // Admins see the villages too, but not where the protected case is.
      const full = await read<MapResult>(admin, '/map/areas', query);
      expect(full.areas).toMatchObject([
        { locality: spot.locality, incidents: 3 },
      ]);
      expect(full.protectedCases).toBe(1);

      const { departmentId } = await ctx.prisma.grievance.findUniqueOrThrow({
        where: { id: secret },
      });
      const cell = await signedIn(ctx.app, 'OFFICER', departmentId);
      expect(await read(cell, '/map/areas', query)).toMatchObject({
        areas: [],
        protectedCases: 1,
      });
    });

    it('uses the same filters for the map and the case list', async () => {
      const spot = { taluka: 'Biloli', locality: 'Old Town' };
      await report(spot, 20);
      await report(spot, 0);
      const { areas } = await read<MapResult>(water, '/map/areas', {
        taluka: 'Biloli',
        state: 'overdue',
      });
      expect(areas).toMatchObject([{ reports: 1, overdueIncidents: 1 }]);
      const list = await read<{ items: unknown[] }>(water, '/grievances', {
        taluka: 'Biloli',
        locality: 'old town',
      });
      expect(list.items).toHaveLength(2);
      expect(
        (await read<{ items: unknown[] }>(other, '/grievances', spot)).items,
      ).toEqual([]);
    });
  });

  describe('reports', () => {
    it('shows a supervisor only their department', async () => {
      const own = await read<PerformanceReport>(
        waterBoss,
        '/reports/performance',
      );
      expect(own.byDepartment.map((item) => item.id)).toEqual(['D002']);
      expect(own.total.overdue).toBeGreaterThan(0);
      const all = await read<PerformanceReport>(senior, '/reports/performance');
      expect(all.byDepartment.length).toBeGreaterThan(1);
      expect(all.total.submitted).toBe(
        all.byDepartment.reduce((sum, item) => sum + item.submitted, 0),
      );
      const none = await read<PerformanceReport>(
        senior,
        '/reports/performance',
        { to: '2020-01-01' },
      );
      expect(none.total).toMatchObject({ submitted: 0, onTimeShare: null });
      await get(water, '/reports/performance').expect(403);

      const load = await read<OfficerWorkload[]>(
        waterBoss,
        '/reports/workload',
      );
      expect(load).toHaveLength(1);
      expect(load[0].openTasks).toBeGreaterThan(0);
    });
  });

  describe('administration', () => {
    it('changes only the confidence limit of a category, and logs it', async () => {
      const patch = (who: Person, body: object) =>
        http()
          .patch(`${API}/admin/categories/C001`)
          .set('Cookie', who.cookie)
          .send(body);
      await patch(senior, { confidenceThreshold: 0.9 }).expect(403);
      await patch(admin, { confidenceThreshold: 1.5 }).expect(400);
      const response = await patch(admin, {
        confidenceThreshold: 0.9,
        slaDays: 99,
      }).expect(200);
      expect(response.body as CategorySettings).toMatchObject({
        confidenceThreshold: 0.9,
        slaDays: 5,
      });
      const { items } = await read<{ items: AuditEntry[] }>(
        admin,
        '/admin/audit',
        { action: 'THRESHOLD_CHANGED' },
      );
      expect(items).toMatchObject([
        { entityId: 'C001', summary: 'Confidence limit 0.85 to 0.9' },
      ]);
    });

    it('shows which integrations are real', async () => {
      const list = await read<IntegrationStatus[]>(
        admin,
        '/admin/integrations',
      );
      expect(list).toContainEqual({
        name: 'SMS',
        mode: 'mock',
        detail: null,
        failed: 0,
      });
      expect(list).toContainEqual(
        expect.objectContaining({ name: 'Assistant', mode: 'off' }) as unknown,
      );
      for (const path of [
        '/admin/audit',
        '/admin/integrations',
        '/admin/agent-runs',
      ]) {
        await get(senior, path).expect(403);
      }
      await get(admin, '/admin/agent-runs').expect(200);
    });

    it('gives guests the lists that the complaint form needs', async () => {
      const response = await http().get(`${API}/categories`).expect(200);
      expect(response.body).toHaveLength(30);
      await http().get(`${API}/departments`).expect(200);
    });
  });
});
