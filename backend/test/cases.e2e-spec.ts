import { randomUUID } from 'node:crypto';
import type {
  CaseDetail,
  CaseSummary,
  CaseTasks,
  CurrentConversation,
  EvidenceReview,
  OtpChallengeResponse,
  Page,
  TimelineEntry,
} from '@hackfusion/shared';
import request from 'supertest';
import { FileStorage } from '../src/integrations/storage/file-storage.js';
import { ClockService } from '../src/modules/clock/services/clock.service.js';
import { AgentWorkerService } from '../src/modules/agent/services/agent-worker.service.js';
import { PolicyImportService } from '../src/modules/policy/services/policy-import.service.js';
import { createTestApp } from './create-app.js';
import { policyFiles, v1 } from './policy-fixtures.js';
import { resetDatabase } from './reset-database.js';
import { signedIn } from './staff-session.js';

const API = '/api/v1';
const HOUR = 3_600_000;
const MINUTE = 60_000;
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
/** Same picture, different bytes. */
const photo = () => Buffer.concat([PNG, Buffer.from(randomUUID())]);
type Person = Awaited<ReturnType<typeof signedIn>>;

const pothole = {
  description: 'A deep pothole is damaging vehicles near the bus stand.',
  categoryId: 'C001',
  taluka: 'Nanded',
  locality: 'Shivaji Nagar',
  answers: { landmark: 'Bus stand', access_blocked: false, days_seen: 4 },
};

describe('Complaint from draft to closure (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let citizen: Person, officer: Person, supervisor: Person;
  let senior: Person, admin: Person;
  const http = () => request(ctx.app.getHttpServer());
  const clock = () => ctx.app.get(ClockService);
  const advance = (ms: number) =>
    clock().set(new Date(clock().now().getTime() + ms));

  const post = (who: Person, path: string, body: object = {}) =>
    http().post(`${API}${path}`).set('Cookie', who.cookie).send(body);
  const load = async (who: Person, id: string) => {
    const response = await http()
      .get(`${API}/grievances/${id}`)
      .set('Cookie', who.cookie)
      .expect(200);
    return response.body as CaseDetail;
  };
  const draft = async (fields: object = {}, who = citizen) => {
    const response = await post(who, '/grievances', {
      clientSubmissionId: randomUUID(),
      ...pothole,
      ...fields,
    }).expect(201);
    return response.body as CaseDetail;
  };
  const submitted = async (fields: object = {}) => {
    const { id, draftVersion } = await draft(fields);
    const response = await post(citizen, `/grievances/${id}/submit`, {
      draftVersion,
    }).expect(200);
    return response.body as CaseDetail;
  };
  const upload = (
    who: Person,
    id: string,
    purpose: string,
    content = photo(),
    name = 'photo.png',
  ) =>
    http()
      .post(`${API}/grievances/${id}/attachments`)
      .set('Cookie', who.cookie)
      .field('purpose', purpose)
      .attach('file', content, name);
  const finishWork = async (who: Person, id: string) => {
    const response = await http()
      .get(`${API}/grievances/${id}/tasks`)
      .set('Cookie', who.cookie)
      .expect(200);
    const [task] = (response.body as CaseTasks).tasks;
    await post(who, `/tasks/${task.id}/start`).expect(200);
    await post(who, `/tasks/${task.id}/complete`, {
      note: 'Filled and rolled',
    }).expect(200);
  };
  /** Runs the photo check. Without a model it cannot be sure, so a supervisor accepts. */
  const acceptPhotos = async (id: string) => {
    while (await ctx.app.get(AgentWorkerService).run());
    const response = await http()
      .get(`${API}/grievances/${id}/evidence-reviews`)
      .set('Cookie', supervisor.cookie)
      .expect(200);
    const [latest] = response.body as EvidenceReview[];
    expect(latest.verdict).toBe('NEEDS_MORE_EVIDENCE');
    await post(supervisor, `/evidence-reviews/${latest.id}/decide`, {
      accept: true,
      note: 'Checked on site',
    }).expect(200);
  };
  const resolve = (who: Person, id: string) =>
    post(who, `/grievances/${id}/resolutions`, {
      description: 'The pothole was filled and levelled.',
    });
  const resolved = async () => {
    const { id } = await submitted();
    await finishWork(officer, id);
    await upload(officer, id, 'BEFORE_RESOLUTION').expect(201);
    await upload(officer, id, 'AFTER_RESOLUTION').expect(201);
    await acceptPhotos(id);
    const response = await resolve(officer, id).expect(200);
    return response.body as CaseDetail;
  };
  const answer = (item: CaseDetail, response: 'CONFIRM' | 'DISPUTE') =>
    post(citizen, `/grievances/${item.id}/resolution-response`, {
      resolutionId: item.resolution!.id,
      response,
    });
  const runChecks = () => post(admin, '/admin/deadline-checks').expect(200);
  const told = (who: Person, topic: string, grievanceId: string) =>
    ctx.prisma.notification.count({
      where: { recipientId: who.user.id, topic, grievanceId },
    });

  // V4: C001 in Nanded belongs to D021, with 3 days, then 12 and 6 hours.
  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    const policy = ctx.app.get(PolicyImportService);
    await policy.import('V1', v1, null);
    for (const version of ['V2', 'V3', 'V4'] as const) {
      await policy.import(version, policyFiles(version), null);
    }
    citizen = await signedIn(ctx.app, 'CITIZEN');
    officer = await signedIn(ctx.app, 'OFFICER', 'D021');
    supervisor = await signedIn(ctx.app, 'SUPERVISOR', 'D021');
    senior = await signedIn(ctx.app, 'SENIOR_OFFICER');
    admin = await signedIn(ctx.app, 'ADMIN');
  });
  beforeEach(() => clock().set(null));
  afterAll(async () => {
    await clock().set(null);
    await ctx.app.close();
  });

  describe('poor connectivity', () => {
    it('creates one case and one reference however often the device retries', async () => {
      const body = { clientSubmissionId: randomUUID(), ...pothole };
      const drafts = await Promise.all(
        [1, 2, 3].map(() => post(citizen, '/grievances', body).expect(201)),
      );
      const ids = drafts.map((r) => (r.body as CaseDetail).id);
      expect(new Set(ids).size).toBe(1);

      const send = () =>
        post(citizen, `/grievances/${ids[0]}/submit`, { draftVersion: 1 });
      const replies = await Promise.all([send(), send(), send()]);
      replies.push(await send());
      expect(replies.map((r) => r.status)).toEqual([200, 200, 200, 200]);
      const references = replies.map((r) => (r.body as CaseDetail).reference);
      expect(new Set(references).size).toBe(1);
      expect(references[0]).toMatch(/^SAM-\d{4}-\d{6}$/);

      const where = { grievanceId: ids[0] };
      expect(await ctx.prisma.departmentTask.count({ where })).toBe(1);
      expect(await ctx.prisma.workOrder.count({ where })).toBe(1);
      expect(await told(citizen, 'case.registered', ids[0])).toBe(1);
    });

    it('does not reveal a case to someone who reuses its submission ID', async () => {
      const clientSubmissionId = randomUUID();
      await draft({ clientSubmissionId });
      const other = await signedIn(ctx.app, 'CITIZEN');
      await post(other, '/grievances', { clientSubmissionId }).expect(409);
    });

    it('lets a guest start, sign in later and submit the same draft', async () => {
      const started = await http()
        .post(`${API}/conversations`)
        .send({ language: 'MR' })
        .expect(201);
      const guest = started.headers['set-cookie'][0].split(';')[0];
      const conversationId = (started.body as { id: string }).id;
      const created = await http()
        .post(`${API}/grievances`)
        .set('Cookie', guest)
        .send({ ...pothole, clientSubmissionId: randomUUID(), conversationId })
        .expect(201);
      const { id } = created.body as CaseDetail;
      await http().get(`${API}/grievances/${id}`).expect(404);
      await http()
        .post(`${API}/grievances/${id}/submit`)
        .set('Cookie', guest)
        .send({ draftVersion: 1 })
        .expect(401);

      const resume = async (cookie: string) => {
        const response = await http()
          .get(`${API}/conversations/current`)
          .set('Cookie', cookie)
          .expect(200);
        return response.body as CurrentConversation;
      };
      expect(await resume(guest)).toMatchObject({
        conversation: { id: conversationId },
        draft: { id, readyToSubmit: true, identityProtected: false },
      });
      expect(await resume('')).toEqual({
        conversation: null,
        messages: [],
        draft: null,
        finished: false,
      });

      const phone = '+919111111111';
      const challenge = await http()
        .post(`${API}/auth/otp/request`)
        .send({ phone })
        .expect(200);
      const signIn = await http()
        .post(`${API}/auth/otp/verify`)
        .set('Cookie', guest)
        .send({
          phone,
          challengeId: (challenge.body as OtpChallengeResponse).challengeId,
          code: /\d{6}/.exec(ctx.sms.at(-1)!.body)![0],
        })
        .expect(200);
      const cookies = signIn.headers['set-cookie'] as unknown as string[];
      const session = cookies
        .find((cookie) => cookie.startsWith('samadhan_session='))!
        .split(';')[0];
      await http()
        .post(`${API}/grievances/${id}/submit`)
        .set('Cookie', session)
        .send({ draftVersion: 1 })
        .expect(200);
      // A sent complaint is finished, so the next visit starts a new one.
      expect((await resume(session)).conversation).toBeNull();
      // The guest cookie no longer opens the claimed case.
      await http()
        .get(`${API}/grievances/${id}`)
        .set('Cookie', guest)
        .expect(404);
    });
  });

  describe('submission', () => {
    it('needs the reviewed version and every required answer', async () => {
      const item = await draft({ answers: { landmark: 'Bus stand' } });
      expect(item.openQuestions.map((q) => q.fieldId)).toEqual([
        'access_blocked',
        'days_seen',
      ]);
      const submit = (draftVersion: number) =>
        post(citizen, `/grievances/${item.id}/submit`, { draftVersion });
      expect(item.readyToSubmit).toBe(false);
      await submit(1).expect(409);
      await http()
        .patch(`${API}/grievances/${item.id}/draft`)
        .set('Cookie', citizen.cookie)
        .send({ answers: { access_blocked: true, days_seen: 9, unknown: 'x' } })
        .expect(200);
      await submit(1).expect(409);
      const done = await submit(2).expect(200);
      expect(done.body).toMatchObject({
        status: 'ASSIGNED',
        department: { id: 'D021' },
        answers: { landmark: 'Bus stand', access_blocked: true, days_seen: 9 },
      });
    });

    it('sends a very urgent case at once, asks for details later and protects it', async () => {
      const item = await draft({
        categoryId: 'C017',
        description: 'Harassment near the stop. Call me on 98765 43210.',
        answers: {},
      });
      expect(item).toMatchObject({
        readyToSubmit: true,
        identityProtected: true,
      });
      const sent = await post(citizen, `/grievances/${item.id}/submit`, {
        draftVersion: 1,
      }).expect(200);
      expect(sent.body).toMatchObject({
        status: 'HUMAN_REVIEW',
        identityProtected: true,
      });
      expect((sent.body as CaseDetail).openQuestions).toHaveLength(2);
      expect(await told(citizen, 'details.requested', item.id)).toBe(1);

      const { department } = sent.body as CaseDetail;
      const cell = await signedIn(ctx.app, 'OFFICER', department!.id);
      const seen = await load(cell, item.id);
      expect(seen.staff!.citizen).toBeNull();
      expect(seen.description).toBe(
        'Harassment near the stop. Call me on [number removed].',
      );
      await http()
        .get(`${API}/grievances/${item.id}`)
        .set('Cookie', officer.cookie)
        .expect(404);

      // Nobody starts work on a sensitive case before a person reviews it.
      const task = await ctx.prisma.departmentTask.findFirstOrThrow({
        where: { grievanceId: item.id },
      });
      const lead = await signedIn(ctx.app, 'SUPERVISOR', department!.id);
      await post(lead, `/tasks/${task.id}/start`).expect(409);
      await post(lead, `/grievances/${item.id}/review`, {
        note: 'Reviewed in private',
      }).expect(200);
      expect(await told(citizen, 'case.reviewed', item.id)).toBe(1);
      await post(lead, `/tasks/${task.id}/start`).expect(200);
    });

    it('still holds a sensitive case that is not very urgent', async () => {
      const { id } = await draft({ categoryId: 'C019', answers: {} });
      await post(citizen, `/grievances/${id}/submit`, {
        draftVersion: 1,
      }).expect(409);
    });

    it('alerts staff once about a very urgent draft, without its content', async () => {
      const item = await draft({
        categoryId: 'C010',
        taluka: 'Umri',
        description: 'A live wire is hanging near the school gate.',
        answers: {},
      });
      const { departmentId } = await ctx.prisma.policyCategory.findFirstOrThrow(
        { where: { versionId: 'V4', categoryId: 'C010' } },
      );
      const local = await ctx.prisma.policyLocalRule.findFirst({
        where: { versionId: 'V4', categoryId: 'C010', taluka: 'Umri' },
      });
      const boss = await signedIn(
        ctx.app,
        'SUPERVISOR',
        local?.departmentId ?? departmentId,
      );
      await advance(MINUTE);
      await runChecks();
      const alerts = () =>
        ctx.prisma.notification.findMany({
          where: { recipientId: boss.user.id, topic: 'draft.very-urgent' },
        });
      expect(await alerts()).toHaveLength(0);
      await advance(MINUTE);
      await runChecks();
      await runChecks();
      expect(await alerts()).toMatchObject([
        { grievanceId: null, variables: { taluka: 'Umri' } },
      ]);
      await http()
        .get(`${API}/grievances/${item.id}`)
        .set('Cookie', boss.cookie)
        .expect(404);
      expect(await told(citizen, 'reminder.draft', item.id)).toBe(1);
      await post(citizen, `/grievances/${item.id}/submit`, {
        draftVersion: 1,
      }).expect(200);
      expect((await load(boss, item.id)).staff!.attentionReason).toBeNull();
    });

    it('tells the citizen when a corrected category changes the date', async () => {
      const { id, department } = await submitted({
        categoryId: 'C006',
        taluka: 'Kinwat',
        answers: { access_blocked: false, recurring: true },
      });
      const lead = await signedIn(ctx.app, 'SUPERVISOR', department!.id);
      const response = await post(lead, `/grievances/${id}/review`, {
        categoryId: 'C007',
        note: 'People dump waste here',
      }).expect(200);
      expect((response.body as CaseDetail).department!.id).toBe(department!.id);
      expect(await told(citizen, 'case.deadline', id)).toBe(1);
      expect(await told(citizen, 'case.moved', id)).toBe(0);
    });

    it('lets staff correct the category before work starts', async () => {
      const { id } = await submitted({
        description: 'Water leaks on the road.',
      });
      const response = await post(officer, `/grievances/${id}/review`, {
        categoryId: 'C003',
        note: 'This is a pipe leak',
      }).expect(200);
      expect(response.body).toMatchObject({
        category: { id: 'C003' },
        department: { id: 'D022' },
      });
      expect(await told(citizen, 'details.requested', id)).toBe(1);
      expect(await told(citizen, 'case.moved', id)).toBe(1);
      const task = await ctx.prisma.departmentTask.findFirstOrThrow({
        where: { grievanceId: id },
      });
      expect(task).toMatchObject({ categoryId: 'C003', departmentId: 'D022' });

      // The correction asked for new details. A day without a reply brings a reminder.
      await advance(25 * HOUR);
      await runChecks();
      expect(await told(citizen, 'reminder.details', id)).toBe(1);
    });
  });

  describe('evidence', () => {
    it('needs finished tasks and paired photos before a resolution', async () => {
      const { id } = await submitted();
      await resolve(officer, id).expect(409);
      await finishWork(officer, id);
      const missing = await resolve(officer, id).expect(409);
      expect((missing.body as { message: string }).message).toMatch(/photo/);
      await upload(officer, id, 'BEFORE_RESOLUTION').expect(201);
      await upload(officer, id, 'AFTER_RESOLUTION').expect(201);
      await resolve(officer, id).expect(409);
      await acceptPhotos(id);
      await resolve(officer, id).expect(200);
    });

    it('checks content, ignores repeats and keeps files private', async () => {
      const { id } = await submitted();
      const script = Buffer.from('<script>alert(1)</script>');
      await upload(citizen, id, 'EVIDENCE', script).expect(400);
      await upload(citizen, id, 'AFTER_RESOLUTION').expect(403);
      const content = photo();
      const first = await upload(citizen, id, 'EVIDENCE', content).expect(201);
      const again = await upload(citizen, id, 'EVIDENCE', content).expect(201);
      expect(again.body).toEqual(first.body);

      const path = `${API}/attachments/${(first.body as { id: string }).id}/content`;
      const file = await http()
        .get(path)
        .set('Cookie', officer.cookie)
        .expect(200);
      const cover = async (person: Person) => {
        const list = await http()
          .get(`${API}/grievances`)
          .set('Cookie', person.cookie)
          .expect(200);
        const { items } = list.body as Page<CaseSummary>;
        return items.find((item) => item.id === id)!.photoId;
      };
      expect(await cover(citizen)).toBeNull();
      const shown = await upload(citizen, id, 'COMPLAINT').expect(201);
      expect(await cover(citizen)).toBe((shown.body as { id: string }).id);
      expect(file.headers['x-content-type-options']).toBe('nosniff');
      expect(file.headers['cache-control']).toBe('private, no-store');
      expect(Buffer.compare(file.body as Buffer, content)).toBe(0);
      const stranger = await signedIn(ctx.app, 'CITIZEN');
      await http().get(path).set('Cookie', stranger.cookie).expect(404);
      await http().get(path).expect(404);
    });
  });

  describe('photos after a fix is reported', () => {
    it('come from both sides until the citizen answers', async () => {
      const { id, attachments } = await resolved();
      expect(attachments.every(({ fromStaff }) => fromStaff)).toBe(true);
      await upload(officer, id, 'AFTER_RESOLUTION').expect(409);
      await upload(citizen, id, 'COMPLAINT').expect(409);
      await upload(admin, id, 'EVIDENCE').expect(403);
      const stranger = await signedIn(ctx.app, 'CITIZEN');
      await upload(stranger, id, 'EVIDENCE').expect(404);

      await upload(supervisor, id, 'EVIDENCE').expect(201);
      await upload(officer, id, 'EVIDENCE').expect(201);
      expect(await told(citizen, 'case.progress', id)).toBe(1);
      await upload(citizen, id, 'EVIDENCE').expect(201);

      const item = await load(citizen, id);
      const extra = item.attachments.filter((f) => f.purpose === 'EVIDENCE');
      expect(extra.map(({ fromStaff }) => fromStaff)).toEqual([
        true,
        true,
        false,
      ]);
      // The checked pair still counts, and a dispute keeps what the citizen sent.
      await answer(item, 'DISPUTE').expect(200);
      const seen = await load(officer, id);
      expect(seen.status).toBe('REOPENED');
      expect(seen.attachments.map((f) => f.id)).toEqual(
        item.attachments.map((f) => f.id),
      );
    });

    it('stop when the complaint is closed', async () => {
      const item = await resolved();
      await answer(item, 'CONFIRM').expect(200);
      await upload(citizen, item.id, 'EVIDENCE').expect(409);
      await upload(supervisor, item.id, 'EVIDENCE').expect(409);
    });

    it('tell the officer once a day while work goes on', async () => {
      const { id } = await submitted();
      await ctx.prisma.grievance.update({
        where: { id },
        data: { assigneeId: officer.user.id },
      });
      await upload(citizen, id, 'EVIDENCE').expect(201);
      await upload(citizen, id, 'EVIDENCE').expect(201);
      expect(await told(officer, 'details.received', id)).toBe(1);
    });
  });

  describe('removing a file', () => {
    const remove = (cookie: string, id: string) =>
      http().delete(`${API}/attachments/${id}`).set('Cookie', cookie);
    const added = async (who: Person, caseId: string) => {
      const { body } = await upload(who, caseId, 'COMPLAINT').expect(201);
      return (body as { id: string }).id;
    };

    it('works on a draft, for its owner only', async () => {
      const { id } = await draft();
      const wrong = await added(citizen, id);
      const kept = await added(citizen, id);
      const { storageKey } = await ctx.prisma.attachment.findUniqueOrThrow({
        where: { id: wrong },
      });
      const stranger = await signedIn(ctx.app, 'CITIZEN');
      for (const other of [stranger, officer, admin]) {
        await remove(other.cookie, wrong).expect(404);
      }
      await http().delete(`${API}/attachments/${wrong}`).expect(404);

      const twice = await Promise.all([
        remove(citizen.cookie, wrong),
        remove(citizen.cookie, wrong),
      ]);
      expect(twice.map(({ status }) => status)).toContain(204);
      const { attachments } = await load(citizen, id);
      expect(attachments.map((file) => file.id)).toEqual([kept]);
      await expect(ctx.app.get(FileStorage).read(storageKey)).rejects.toThrow();
    });

    it('works for a guest', async () => {
      const started = await http()
        .post(`${API}/conversations`)
        .send({ language: 'EN' })
        .expect(201);
      const cookie = started.headers['set-cookie'][0].split(';')[0];
      const created = await http()
        .post(`${API}/grievances`)
        .set('Cookie', cookie)
        .send({
          clientSubmissionId: randomUUID(),
          conversationId: (started.body as { id: string }).id,
        })
        .expect(201);
      const guest = { cookie } as Person;
      const { id } = created.body as CaseDetail;
      await remove(cookie, await added(guest, id)).expect(204);
      expect((await load(guest, id)).attachments).toEqual([]);
    });

    it('is refused once the complaint is sent', async () => {
      const { id } = await submitted();
      const file = await added(citizen, id);
      await remove(citizen.cookie, file).expect(409);
      expect((await load(citizen, id)).attachments).toHaveLength(1);
    });
  });

  describe('a citizen who never replies', () => {
    // Weeks pass for every other case in this file too, so the checks have much to do.
    it(
      'gets three reminders, and the case never closes by itself',
      { timeout: 15_000 },
      async () => {
        const item = await resolved();
        for (const days of [1, 2, 4, 60]) {
          await advance(days * 24 * HOUR + HOUR);
          await runChecks();
          await runChecks();
        }
        expect(await told(citizen, 'reminder.resolution', item.id)).toBe(3);
        expect(await told(supervisor, 'case.citizen-silent', item.id)).toBe(1);
        const after = await load(officer, item.id);
        expect(after.status).toBe('RESOLVED');
        expect(after.resolution!.response).toBeNull();
        // A late answer still works.
        const closed = await answer(item, 'CONFIRM').expect(200);
        expect(closed.body).toMatchObject({ status: 'CLOSED' });
      },
    );

    it('reminds about an unfinished draft and keeps it', async () => {
      const item = await draft();
      await advance(25 * HOUR);
      await runChecks();
      expect(await told(citizen, 'reminder.draft', item.id)).toBe(1);
      expect((await load(citizen, item.id)).status).toBe('DRAFT');
    });
  });

  it('lets an admin follow every case, and change none', async () => {
    const asAdmin = (path: string) =>
      http().get(`${API}${path}`).set('Cookie', admin.cookie);
    const open = await submitted();
    await upload(citizen, open.id, 'EVIDENCE').expect(201);
    const seen = await load(admin, open.id);
    expect(seen.description).toBe(open.description);
    expect(seen.staff!.citizen).toBeNull();
    await asAdmin(`/attachments/${seen.attachments[0].id}/content`).expect(200);
    const timeline = await asAdmin(`/grievances/${open.id}/timeline`).expect(
      200,
    );
    expect(timeline.body).toMatchObject([{ event: 'REGISTERED' }]);
    const list = await asAdmin(`/grievances?search=${open.reference}`).expect(
      200,
    );
    expect((list.body as { items: unknown[] }).items).toHaveLength(1);
    await asAdmin(`/grievances/${open.id}/ai-review`).expect(200);

    const tasks = await asAdmin(`/grievances/${open.id}/tasks`).expect(200);
    const [task] = (tasks.body as CaseTasks).tasks;
    await post(admin, `/tasks/${task.id}/start`).expect(403);
    await post(admin, `/grievances/${open.id}/updates`, {
      message: 'Hello',
    }).expect(403);
    await resolve(admin, open.id).expect(403);
    await upload(admin, open.id, 'BEFORE_RESOLUTION').expect(403);

    // Unsent drafts belong to the citizen alone.
    const { id: draftId } = await draft();
    await asAdmin(`/grievances/${draftId}`).expect(404);

    const hidden = await submitted({
      categoryId: 'C017',
      description: 'A named man follows me to work.',
    });
    await upload(citizen, hidden.id, 'EVIDENCE').expect(201);
    const file = await ctx.prisma.attachment.findFirstOrThrow({
      where: { grievanceId: hidden.id },
    });
    expect(await load(admin, hidden.id)).toMatchObject({
      identityProtected: true,
      description: null,
      answers: {},
      attachments: [],
      staff: { citizen: null },
    });
    await asAdmin(`/attachments/${file.id}/content`).expect(404);

    // Words from the case also reach the AI review, the tasks and the history.
    const secret = 'A named man';
    await ctx.prisma.agentRun.create({
      data: {
        grievanceId: hidden.id,
        trigger: 'CASE_SUBMITTED',
        status: 'SUCCEEDED',
        steps: {
          create: { sequence: 1, agent: 'INTAKE', aiSummary: secret },
        },
      },
    });
    await ctx.prisma.departmentTask.updateMany({
      where: { grievanceId: hidden.id },
      data: { title: secret },
    });
    await ctx.prisma.grievanceHistory.updateMany({
      where: { grievanceId: hidden.id },
      data: { reason: secret, publicUpdate: secret },
    });
    for (const part of ['timeline', 'tasks', 'ai-review', 'evidence-reviews']) {
      const path = `/grievances/${hidden.id}/${part}`;
      const { body } = await asAdmin(path).expect(200);
      expect(JSON.stringify(body)).not.toContain(secret);
      if (part === 'evidence-reviews') continue;
      const forSenior = await http()
        .get(`${API}${path}`)
        .set('Cookie', senior.cookie)
        .expect(200);
      expect(JSON.stringify(forSenior.body)).toContain(secret);
    }
  });

  it("finds a case by part of its number, but not someone else's", async () => {
    const first = await submitted();
    await submitted();
    const find = async (who: Person) => {
      const response = await http()
        .get(`${API}/grievances`)
        .query({ search: first.reference!.slice(4).toLowerCase() })
        .set('Cookie', who.cookie)
        .expect(200);
      return (response.body as Page<CaseSummary>).items.map(({ id }) => id);
    };
    expect(await find(officer)).toEqual([first.id]);
    expect(await find(await signedIn(ctx.app, 'CITIZEN'))).toEqual([]);
  });

  describe('disputes and missed deadlines', () => {
    it('goes from officer to supervisor to senior officer under one ID', async () => {
      const item = await resolved();
      const replies = await Promise.all([
        answer(item, 'DISPUTE'),
        answer(item, 'DISPUTE'),
      ]);
      expect(replies.map((r) => r.status)).toEqual([200, 200]);
      await answer(item, 'CONFIRM').expect(409);

      const disputed = await load(supervisor, item.id);
      expect(disputed).toMatchObject({
        reference: item.reference,
        submittedAt: item.submittedAt,
        dueAt: item.dueAt,
        status: 'REOPENED',
        escalationLevel: 'SUPERVISOR',
        escalationCause: 'NOT_FIXED',
        staff: { escalationOwner: { id: supervisor.user.id } },
      });
      const left =
        new Date(disputed.escalationDueAt!).getTime() - clock().now().getTime();
      expect(Math.round(left / HOUR)).toBe(12);
      expect(await told(supervisor, 'case.escalated-to-you', item.id)).toBe(1);

      await advance(13 * HOUR);
      await Promise.all([runChecks(), runChecks()]);
      expect(await load(senior, item.id)).toMatchObject({
        escalationLevel: 'SENIOR_OFFICER',
        staff: { escalationOwner: { id: senior.user.id } },
      });
      expect(await told(senior, 'case.escalated-to-you', item.id)).toBe(1);

      await advance(7 * HOUR);
      await runChecks();
      await runChecks();
      const flagged = await load(senior, item.id);
      expect(flagged.staff!.attentionReason).toMatch(/senior officer level/);
      const steps = await ctx.prisma.escalation.findMany({
        where: { grievanceId: item.id },
        orderBy: { createdAt: 'asc' },
      });
      expect(
        steps.map((s) => `${s.trigger} ${s.fromLevel}>${s.toLevel}`),
      ).toEqual([
        'CITIZEN_DISPUTE OFFICER>SUPERVISOR',
        'DEADLINE_MISSED SUPERVISOR>SENIOR_OFFICER',
        'DEADLINE_MISSED SENIOR_OFFICER>SENIOR_OFFICER',
      ]);
      expect(steps.every((step) => step.previousDueAt !== null)).toBe(true);

      const response = await http()
        .get(`${API}/grievances/${item.id}/timeline`)
        .set('Cookie', senior.cookie)
        .expect(200);
      const timeline = response.body as TimelineEntry[];
      expect(timeline.map((entry) => entry.reason)).toEqual([
        'Submitted by the citizen.',
        'Road Inspection Cell started work.',
        'The department reported a fix.',
        'The citizen disputed the fix.',
        'The citizen disputed the resolution.',
        'The supervisor deadline was missed.',
        'The senior officer deadline was missed.',
      ]);
      const own = await http()
        .get(`${API}/grievances/${item.id}/timeline`)
        .set('Cookie', citizen.cookie)
        .expect(200);
      expect(
        (own.body as TimelineEntry[]).every((entry) => entry.reason === null),
      ).toBe(true);
      expect(
        (own.body as TimelineEntry[]).flatMap((entry) => entry.cause ?? []),
      ).toEqual(['NOT_FIXED', 'LATE']);
      // Reopening already said it. Only the missed deadline is news.
      expect(await told(citizen, 'case.reopened', item.id)).toBe(1);
      expect(await told(citizen, 'case.escalated', item.id)).toBe(1);

      // The work must be done again, with a new photo, before a second resolution.
      await resolve(officer, item.id).expect(409);
      await finishWork(officer, item.id);
      await resolve(officer, item.id).expect(409);
      await upload(officer, item.id, 'AFTER_RESOLUTION').expect(201);
      await acceptPhotos(item.id);
      const second = await resolve(officer, item.id).expect(200);
      const closed = await answer(second.body as CaseDetail, 'CONFIRM');
      expect(closed.body).toMatchObject({
        status: 'CLOSED',
        reference: item.reference,
      });
    });

    it('escalates an untouched case once after its first deadline', async () => {
      const item = await submitted();
      await advance(3 * 24 * HOUR - HOUR);
      await runChecks();
      expect((await load(officer, item.id)).escalationLevel).toBe('OFFICER');
      await advance(26 * HOUR);
      await runChecks();
      await runChecks();
      expect(await load(officer, item.id)).toMatchObject({
        escalationLevel: 'SUPERVISOR',
        dueAt: item.dueAt,
        overdue: true,
      });
      expect(
        await ctx.prisma.escalation.count({ where: { grievanceId: item.id } }),
      ).toBe(1);
    });
  });
});
