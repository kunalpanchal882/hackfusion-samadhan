import type {
  CaseDetail,
  CaseRevealState,
  RevealToVote,
} from '@hackfusion/shared';
import request from 'supertest';
import { REVEAL_VOTE_MS } from '../src/constants/reveals.js';
import { DeadlineChecksService } from '../src/modules/cases/services/deadline-checks.service.js';
import { ClockService } from '../src/modules/clock/services/clock.service.js';
import { PolicyImportService } from '../src/modules/policy/services/policy-import.service.js';
import { createTestApp } from './create-app.js';
import { v1 } from './policy-fixtures.js';
import { resetDatabase } from './reset-database.js';
import { signedIn } from './staff-session.js';
import { submitCase } from './submitted-case.js';

const API = '/api/v1';
const NAME = 'Asha Test';
type Person = Awaited<ReturnType<typeof signedIn>>;

describe('Votes on a hidden name (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let citizen: Person, senior: Person, admin: Person;
  let officer: Person, boss: Person;
  let voters: Person[];
  let lead: string;
  const get = (who: Person, path: string) =>
    request(ctx.app.getHttpServer())
      .get(`${API}${path}`)
      .set('Cookie', who.cookie);
  const post = (who: Person, path: string, body: object = {}) =>
    request(ctx.app.getHttpServer())
      .post(`${API}${path}`)
      .set('Cookie', who.cookie)
      .send(body);
  const vote = (who: Person, id: string, approve: boolean) =>
    post(who, `/name-reveals/${id}/votes`, { approve, reason: 'My reason' });
  const show = (who: Person, id: string) =>
    post(who, `/grievances/${id}/name-reveal/show`);
  const state = async (id: string) =>
    (await get(boss, `/grievances/${id}/name-reveal`).expect(200))
      .body as CaseRevealState;

  const report = (categoryId = 'C017') =>
    submitCase(ctx.app, {
      citizenId: citizen.user.id,
      categoryId,
      taluka: 'Loha',
      submittedAt: new Date(),
    });
  const ask = async () => {
    const { id } = await report();
    const { body } = await post(boss, `/grievances/${id}/name-reveal`, {
      reason: 'Needed to protect this person',
    }).expect(201);
    return { id, voteId: (body as CaseRevealState).latest!.id };
  };

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    await ctx.app.get(PolicyImportService).import('V1', v1, null);
    citizen = await signedIn(ctx.app, 'CITIZEN');
    await ctx.prisma.user.update({
      where: { id: citizen.user.id },
      data: { name: NAME },
    });
    lead = (await report()).departmentId!;
    officer = await signedIn(ctx.app, 'OFFICER', lead);
    boss = await signedIn(ctx.app, 'SUPERVISOR', lead);
    senior = await signedIn(ctx.app, 'SENIOR_OFFICER');
    admin = await signedIn(ctx.app, 'ADMIN');
    const others = await ctx.prisma.department.findMany({
      where: { id: { not: lead } },
      orderBy: { id: 'asc' },
      take: 4,
    });
    voters = await Promise.all(
      others.map(({ id }) => signedIn(ctx.app, 'SUPERVISOR', id)),
    );
  });
  beforeEach(() => ctx.app.get(ClockService).set(null));
  afterAll(async () => {
    await ctx.app.get(ClockService).set(null);
    await ctx.app.close();
  });

  it('shows the name to the senior officer only, after enough votes', async () => {
    const { id, voteId } = await ask();
    await show(senior, id).expect(404);

    const listed = (await get(voters[0], '/name-reveals').expect(200))
      .body as RevealToVote[];
    expect(listed.map((item) => item.id)).toEqual([voteId]);
    expect(JSON.stringify(listed)).not.toContain(NAME);
    // Voters still cannot open the case.
    await get(voters[0], `/grievances/${id}`).expect(404);

    await vote(voters[0], voteId, true).expect(204);
    await vote(voters[1], voteId, true).expect(204);
    expect((await state(id)).latest).toMatchObject({
      status: 'OPEN',
      approvals: 2,
    });
    await vote(voters[2], voteId, true).expect(204);
    expect((await state(id)).latest!.status).toBe('APPROVED');
    await vote(voters[3], voteId, false).expect(409);

    expect((await show(senior, id).expect(200)).body).toEqual({ name: NAME });
    for (const who of [admin, boss, officer, voters[0], citizen]) {
      await show(who, id).expect(403);
    }
    for (const who of [senior, admin, boss]) {
      const { body } = await get(who, `/grievances/${id}`).expect(200);
      expect((body as CaseDetail).staff!.citizen).toBeNull();
    }
    expect(
      await ctx.prisma.auditLog.count({
        where: { grievanceId: id, action: 'NAME_VIEWED' },
      }),
    ).toBe(1);
    const told = await ctx.prisma.notification.findMany({
      where: { grievanceId: id, topic: 'case.name-shown' },
    });
    expect(told.map((item) => item.recipientId)).toEqual([citizen.user.id]);
  });

  it('lets only supervisors of departments outside the case vote, once', async () => {
    const { id, voteId } = await ask();
    await vote(boss, voteId, true).expect(404);
    for (const who of [officer, senior, admin]) {
      await vote(who, voteId, true).expect(403);
    }
    expect((await get(boss, '/name-reveals')).body).toEqual([]);

    const twice = await Promise.all([
      vote(voters[0], voteId, true),
      vote(voters[0], voteId, true),
    ]);
    expect(twice.map(({ status }) => status).toSorted((a, b) => a - b)).toEqual(
      [204, 409],
    );

    // A department that joins the case loses its vote.
    const task = await ctx.prisma.departmentTask.findFirstOrThrow({
      where: { grievanceId: id },
    });
    await ctx.prisma.departmentTask.update({
      where: { id: task.id },
      data: { departmentId: voters[1].user.departmentId!, assigneeId: null },
    });
    await vote(voters[1], voteId, true).expect(404);
  });

  it('keeps the name hidden when most vote against it', async () => {
    const { id, voteId } = await ask();
    await vote(voters[0], voteId, false).expect(204);
    await vote(voters[1], voteId, false).expect(204);
    expect(await state(id)).toMatchObject({
      latest: { status: 'REJECTED' },
      canRequest: true,
    });
    await show(senior, id).expect(404);
  });

  it('ends a vote with too few votes when the time is over', async () => {
    const { id, voteId } = await ask();
    await vote(voters[0], voteId, true).expect(204);
    const clock = ctx.app.get(ClockService);
    await clock.set(new Date(Date.now() + REVEAL_VOTE_MS + 60_000));
    await vote(voters[1], voteId, true).expect(409);
    await ctx.app.get(DeadlineChecksService).run();
    expect((await state(id)).latest!.status).toBe('REJECTED');
  });

  it('refuses a second vote on one case, an officer and a case without a hidden name', async () => {
    const { id } = await ask();
    const body = { reason: 'Needed for the case' };
    await post(senior, `/grievances/${id}/name-reveal`, body).expect(409);
    await post(officer, `/grievances/${id}/name-reveal`, body).expect(403);
    await post(admin, `/grievances/${id}/name-reveal`, body).expect(403);
    await post(voters[0], `/grievances/${id}/name-reveal`, body).expect(404);
    const open = await report('C003');
    await post(senior, `/grievances/${open.id}/name-reveal`, body).expect(409);
  });
});
