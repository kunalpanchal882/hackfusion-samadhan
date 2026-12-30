import type { PolicyDecision, PolicyImportResult } from '@hackfusion/shared';
import request from 'supertest';
import { PolicyImportService } from '../src/modules/policy/services/policy-import.service.js';
import { createTestApp } from './create-app.js';
import { badMasters, policyFiles, v1 } from './policy-fixtures.js';
import { resetDatabase } from './reset-database.js';
import { signedIn } from './staff-session.js';
import { submitCase } from './submitted-case.js';

const API = '/api/v1';

describe('Live policy updates (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let admin: string;
  let citizen: Awaited<ReturnType<typeof signedIn>>;
  let caseId: string;
  const submittedAt = new Date('2026-12-28T06:00:00Z');
  const http = () => request(ctx.app.getHttpServer());

  const apply = (version: string, files: object, cookie = admin) =>
    http()
      .post(`${API}/admin/policies`)
      .set('Cookie', cookie)
      .send({ version, files });
  const activate = (version: string, cookie = admin) =>
    http()
      .post(`${API}/admin/policies/${version}/activate`)
      .set('Cookie', cookie);
  const potholeRule = async () => {
    const response = await http()
      .get(`${API}/policies/evaluate`)
      .set('Cookie', citizen.cookie)
      .query({
        categoryId: 'C001',
        taluka: 'Nanded',
        submittedOn: '2026-12-28',
      })
      .expect(200);
    return response.body as PolicyDecision;
  };
  const loadCase = () =>
    ctx.prisma.grievance.findUniqueOrThrow({
      where: { id: caseId },
      include: { tasks: true, history: { orderBy: { createdAt: 'asc' } } },
    });

  // These steps run in order against one running app, as in the demo.
  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    await ctx.app.get(PolicyImportService).import('V1', v1, null);
    admin = (await signedIn(ctx.app, 'ADMIN')).cookie;
    citizen = await signedIn(ctx.app, 'CITIZEN');
    await signedIn(ctx.app, 'OFFICER', 'D001');
    const { id } = await submitCase(ctx.app, {
      citizenId: citizen.user.id,
      categoryId: 'C001',
      taluka: 'Nanded',
      submittedAt,
    });
    caseId = id;
  });
  afterAll(() => ctx.app.close());

  it('starts on V1', async () => {
    expect(await potholeRule()).toMatchObject({
      version: 'V1',
      departmentId: 'D001',
      dueOn: '2027-01-02',
      questions: [],
    });
  });

  it('allows only an admin, and only in order', async () => {
    const supervisor = await signedIn(ctx.app, 'SUPERVISOR', 'D001');
    await apply('V2', policyFiles('V2'), supervisor.cookie).expect(403);
    await activate('V2', supervisor.cookie).expect(403);
    await activate('V9').expect(400);
    // The files of V4 are fine, but V2 and V3 come first.
    const early = await activate('V4').expect(400);
    expect(early.body).toMatchObject({ activeVersion: 'V1' });
    const response = await apply('V3', policyFiles('V3')).expect(400);
    expect(response.body).toMatchObject({
      activeVersion: 'V1',
      problems: [{ message: 'Apply updates in order. The next one is V2' }],
    });
  });

  it('applies V2 to the open case without changing its ID, date or history', async () => {
    const before = await loadCase();
    const response = await activate('V2').expect(200);
    expect(response.body).toMatchObject({
      status: 'ACTIVATED',
      summary: { casesReviewed: 1, casesChanged: 1, tasksMoved: 1 },
    });
    expect(await potholeRule()).toMatchObject({
      version: 'V2',
      departmentId: 'D021',
      dueOn: '2027-01-01',
      questions: [{ fieldId: 'landmark' }],
    });

    const after = await loadCase();
    expect(after).toMatchObject({
      reference: before.reference,
      submittedAt,
      departmentId: 'D021',
      slaDays: 4,
      missingDetails: ['landmark'],
      policyVersionId: 'V2',
    });
    expect(after.dueAt!.toISOString()).toBe('2027-01-01T18:29:59.999Z');
    expect(after.tasks[0]).toMatchObject({ departmentId: 'D021', slaDays: 4 });
    expect(after.history.at(-1)!.reason).toMatch(
      /D001 to D021.*5 to 4 days.*landmark/,
    );
    const asked = await ctx.prisma.notification.findMany({
      where: { recipientId: citizen.user.id },
      orderBy: { topic: 'asc' },
    });
    expect(asked).toMatchObject([
      { topic: 'case.moved' },
      { topic: 'details.requested', variables: { fields: ['landmark'] } },
    ]);
  });

  it('does nothing when V2 is applied again, even twice at once', async () => {
    const count = async () => [
      await ctx.prisma.workOrder.count(),
      await ctx.prisma.grievanceHistory.count(),
      await ctx.prisma.notification.count(),
    ];
    const before = await count();
    expect(before[0]).toBe(2);
    const responses = await Promise.all([
      apply('V2', policyFiles('V2')),
      apply('V2', policyFiles('V2')),
    ]);
    for (const { body } of responses) {
      expect((body as PolicyImportResult).status).toBe('UNCHANGED');
    }
    expect(await count()).toEqual(before);
    await apply(
      'V2',
      policyFiles('V2', (csv) => csv.replace(',4,', ',9,')),
    ).expect(400);
  });

  it.each(Object.keys(badMasters) as (keyof typeof badMasters)[])(
    'rejects the bad V3 file %s and keeps V2 whole',
    async (name) => {
      const response = await apply(
        'V3',
        policyFiles('V3', badMasters[name]),
      ).expect(400);
      expect(response.body).toMatchObject({ activeVersion: 'V2' });
      expect((response.body as { problems: unknown[] }).problems).toHaveLength(
        1,
      );
      expect(await potholeRule()).toMatchObject({ version: 'V2', slaDays: 4 });
      expect(await ctx.prisma.grievanceCategory.count()).toBe(40);
      expect(
        await ctx.prisma.policyVersion.count({ where: { id: 'V3' } }),
      ).toBe(0);
    },
  );

  it('asks only for details still missing in V3 and V4', async () => {
    await ctx.prisma.grievance.update({
      where: { id: caseId },
      data: { answers: { landmark: 'Bus stand' }, missingDetails: [] },
    });
    await apply('V3', policyFiles('V3')).expect(200);
    expect(await loadCase()).toMatchObject({
      slaDays: 2,
      departmentId: 'D021',
      evidenceMode: 'BEFORE_AFTER',
      missingDetails: ['access_blocked'],
    });
    await activate('V4').expect(200);
    expect(await loadCase()).toMatchObject({
      slaDays: 3,
      missingDetails: ['access_blocked', 'days_seen'],
    });
    // Same department, but 4, then 2, then 3 days.
    expect(
      await ctx.prisma.notification.count({
        where: { grievanceId: caseId, topic: 'case.deadline' },
      }),
    ).toBe(2);
    // The department did not change again, so no extra work order.
    expect(await ctx.prisma.workOrder.count()).toBe(2);
  });

  it('keeps a log of every attempt with the reasons', async () => {
    const response = await http()
      .get(`${API}/admin/policies`)
      .set('Cookie', admin)
      .expect(200);
    const { versions, imports } = response.body as {
      versions: { id: string; status: string }[];
      imports: { status: string }[];
    };
    expect(versions.map((v) => `${v.id} ${v.status}`)).toEqual([
      'V4 ACTIVE',
      'V3 SUPERSEDED',
      'V2 SUPERSEDED',
      'V1 SUPERSEDED',
    ]);
    const total = (status: string) =>
      imports.filter((entry) => entry.status === status).length;
    expect([total('ACTIVATED'), total('UNCHANGED'), total('REJECTED')]).toEqual(
      [4, 2, 7],
    );
  });

  it('moves the demo clock for admins only', async () => {
    const now = '2027-02-01T00:00:00+05:30';
    await http()
      .put(`${API}/admin/clock`)
      .set('Cookie', citizen.cookie)
      .send({ now })
      .expect(403);
    const moved = await http()
      .put(`${API}/admin/clock`)
      .set('Cookie', admin)
      .send({ now })
      .expect(200);
    expect(moved.body).toMatchObject({ simulated: true });
    // Sessions use real time, so the admin is still signed in.
    await http()
      .put(`${API}/admin/clock`)
      .set('Cookie', admin)
      .send({ now: null })
      .expect(200);
  });
});
