import { randomUUID } from 'node:crypto';
import type {
  CaseDetail,
  CurrentConversation,
  OtpChallengeResponse,
} from '@hackfusion/shared';
import request from 'supertest';
import { PHONE_TEXT } from '../src/constants/phone-messages.js';
import { WHATSAPP_TEXT } from '../src/constants/whatsapp-messages.js';
import { PolicyImportService } from '../src/modules/policy/services/policy-import.service.js';
import { createTestApp } from './create-app.js';
import { PhoneCall } from './phone-call.js';
import { v1 } from './policy-fixtures.js';
import { resetDatabase } from './reset-database.js';
import { type ScriptStep, scriptedModel } from './scripted-model.js';
import { signedIn } from './staff-session.js';

const API = '/api/v1';
const PHONE = PHONE_TEXT.EN;
const CHAT = WHATSAPP_TEXT.EN;
const THREAT = 'C026';

const report = (categoryId: string, description: string): ScriptStep[] => [
  {
    call: 'save_details',
    input: {
      description,
      categoryId,
      taluka: 'Nanded',
      locality: 'Shivaji Nagar',
      affectedPopulation: null,
      answers: [],
    },
  },
  { call: 'show_review', input: {} },
  { say: ['I will send this now.'] },
];
const threat = report(THREAT, 'A man is threatening me with a knife');
const pothole = report('C001', 'Large pothole near the bus stand');

describe('Very urgent complaints before the phone is checked (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let supervisor: Awaited<ReturnType<typeof signedIn>>;
  let nextPhone = 9_500_000_000;
  const http = () => request(ctx.app.getHttpServer());
  const newPhone = () => `+91${nextPhone++}`;
  const script = (...steps: ScriptStep[]) => {
    ctx.model.current = scriptedModel(...steps);
  };
  const codeFor = (phone: string) =>
    /\b\d{6}\b/.exec(ctx.sms.findLast(({ to }) => to === phone)!.body)![0];
  const sentFrom = (contactPhone: string) =>
    ctx.prisma.grievance.findMany({
      where: { identity: { contactPhone }, submittedAt: { not: null } },
    });
  const ownedBy = (phone: string) =>
    ctx.prisma.grievance.findMany({
      where: { identity: { conversation: { citizen: { phone } } } },
    });
  const alertsAbout = (grievanceId: string) =>
    ctx.prisma.notification.count({
      where: {
        grievanceId,
        topic: 'case.very-urgent',
        recipientId: supervisor.user.id,
      },
    });
  const asStaff = async (id: string) => {
    const response = await http()
      .get(`${API}/grievances/${id}`)
      .set('Cookie', supervisor.cookie)
      .expect(200);
    return response.body as CaseDetail;
  };

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    await ctx.app.get(PolicyImportService).import('V1', v1, null);
    const { departmentId } = await ctx.prisma.policyCategory.findFirstOrThrow({
      where: { versionId: 'V1', categoryId: THREAT },
    });
    supervisor = await signedIn(ctx.app, 'SUPERVISOR', departmentId);
  });
  beforeEach(() => {
    ctx.whatsapp.state = 'connected';
    ctx.model.current = null;
    ctx.failing.sms = false;
  });
  afterAll(() => ctx.app.close());

  describe('by phone', () => {
    /** Has just been asked whether to send it. */
    const asked = async (phone: string | null, steps = threat) => {
      const made = new PhoneCall(ctx.app, phone);
      await made.start();
      await made.press('3');
      script(...steps);
      const answer = await made.say('A man is threatening me with a knife');
      return { made, answer };
    };

    it('is registered on a yes, and the code comes afterwards', async () => {
      const phone = newPhone();
      const { made, answer } = await asked(phone);
      expect(answer).toContain('Shall I send it now?');
      expect(await sentFrom(phone)).toEqual([]);

      const done = await made.say('Yes');
      expect(done).toContain('registered as very urgent');
      expect(done).toContain('or press 0 to skip');
      const [item] = await sentFrom(phone);
      expect(item).toMatchObject({ priority: 'CRITICAL', sensitive: true });
      expect(await alertsAbout(item.id)).toBe(1);
      expect((await asStaff(item.id)).staff).toMatchObject({
        citizen: null,
        phoneVerified: false,
      });
      expect(
        await ctx.prisma.confirmationRequest.findFirst({
          where: { grievanceId: item.id },
        }),
      ).toMatchObject({ status: 'CONFIRMED', recipientId: null });
      expect(await ctx.prisma.user.count({ where: { phone } })).toBe(0);

      await made.press(codeFor(phone));
      expect(await ownedBy(phone)).toMatchObject([{ id: item.id }]);
      expect((await asStaff(item.id)).staff?.phoneVerified).toBe(true);
    });

    it('stays registered without the code, and shows nothing to a later caller', async () => {
      const phone = newPhone();
      const { made } = await asked(phone);
      await made.press('1');
      expect(await made.press('0')).toBe(PHONE.urgentNotChecked);
      const [item] = await sentFrom(phone);
      expect(item.submittedAt).not.toBeNull();

      // Someone could have faked this number, so checking it later brings no case with it.
      await ctx.prisma.otpChallenge.updateMany({
        data: { createdAt: new Date(Date.now() - 120_000) },
      });
      const later = new PhoneCall(ctx.app, phone);
      await later.start();
      await later.press('3');
      script(
        { call: 'check_my_complaints', input: {} },
        { say: ['I will check your phone first.'] },
        { call: 'check_my_complaints', input: {} },
        { say: ['There is nothing yet.'] },
      );
      await later.say('Where is my complaint?');
      await later.press(codeFor(phone));
      expect(await ownedBy(phone)).toEqual([]);
    });

    it('goes on listening while it waits for the code', async () => {
      const phone = newPhone();
      const { made } = await asked(phone);
      await made.press('1');
      script({ say: ['Call 112 now.'] });
      expect(await made.say('He is at the door')).toBe('Call 112 now.');
      expect(await made.say('it is 482913')).toBe(PHONE.codeOnKeypad);
      await made.press(codeFor(phone));
      expect(await ownedBy(phone)).toHaveLength(1);
    });

    it('is registered with a hidden number, which can be typed later', async () => {
      const { made } = await asked(null);
      const done = await made.press('1');
      expect(done).toContain('registered as very urgent');
      expect(done).toContain(PHONE.askNumber);
      const typed = newPhone();
      await made.press(typed.slice(3));
      expect(await sentFrom(typed)).toHaveLength(1);
    });

    it('is registered even when no SMS can be sent', async () => {
      const phone = newPhone();
      const { made } = await asked(phone);
      ctx.failing.sms = true;
      expect(await made.press('1')).toContain(PHONE.urgentNotChecked);
      expect(await sentFrom(phone)).toHaveLength(1);
    });

    it('sends nothing without a yes', async () => {
      const { made } = await asked(newPhone());
      expect(await made.press('3')).toBe(PHONE.cancelled);
      const { conversationId } = await ctx.prisma.callSession.findFirstOrThrow({
        where: { providerCallId: made.id },
      });
      expect(
        await ctx.prisma.grievance.findMany({
          where: { identity: { conversationId } },
        }),
      ).toMatchObject([{ status: 'CANCELLED', submittedAt: null }]);
    });

    it('still needs the code first for anything else', async () => {
      const phone = newPhone();
      const { made } = await asked(phone, pothole);
      expect(await made.press('1')).toContain('First I must check your phone');
      expect(await sentFrom(phone)).toEqual([]);
    });
  });

  describe('on WhatsApp', () => {
    const say = async (
      phone: string,
      text: string,
      extra: Parameters<typeof ctx.whatsapp.receive>[2] = {},
    ) => {
      const before = ctx.whatsapps.length;
      await ctx.whatsapp.receive(phone, text, extra);
      return ctx.whatsapps.slice(before).map(({ body }) => body);
    };

    it('answers danger at once, sends on 1 and asks for the name last', async () => {
      const phone = newPhone();
      script(...threat);
      const [answer, review] = await say(
        phone,
        'A man is threatening me with a knife',
      );
      expect(answer).toBe('I will send this now.');
      expect(review).toContain('Reply *1* to send it now');
      expect(review).toContain('Shivaji Nagar, Nanded');
      expect(review).not.toContain('knife');

      const [done, next] = await say(phone, '1');
      const [item] = await sentFrom(phone);
      expect(done).toContain(item.reference);
      expect(next).toBe(CHAT.urgentAskName);
      expect(await alertsAbout(item.id)).toBe(1);

      await say(phone, 'SKIP');
      expect(await say(phone, codeFor(phone))).toEqual([CHAT.verifiedNoName]);
      expect(await ownedBy(phone)).toMatchObject([
        { id: item.id, source: 'WHATSAPP' },
      ]);
    });

    it('lets a known citizen confirm danger here too', async () => {
      const phone = newPhone();
      const { user } = await signedIn(ctx.app, 'CITIZEN');
      await ctx.prisma.user.update({
        where: { id: user.id },
        data: { phone, phoneVerifiedAt: new Date() },
      });
      script(...threat);
      const [, review] = await say(phone, 'A man is threatening me');
      expect(review).toContain('Reply *1* to send it now');
      const [done] = await say(phone, '1');
      const [item] = await ownedBy(phone);
      expect(done).toContain(item.reference);
      expect(await alertsAbout(item.id)).toBe(1);
    });

    it('keeps the name when the code never comes', async () => {
      const phone = newPhone();
      script(...threat);
      await say(phone, 'मुझे चाकू से धमकी दी जा रही है');
      await say(phone, '1');
      await say(phone, 'Sunita Patil');
      const [{ id }] = await sentFrom(phone);
      expect(
        await ctx.prisma.grievanceIdentity.findUnique({
          where: { grievanceId: id },
        }),
      ).toMatchObject({ contactName: 'Sunita Patil', contactPhone: phone });
    });

    it('can report new danger while the code is awaited', async () => {
      const phone = newPhone();
      script(...threat, { say: ['Call 112 now.'] });
      await say(phone, 'A man is threatening me with a knife');
      await say(phone, '1');
      expect(await say(phone, 'He has a gun and is beating my son')).toEqual([
        'Call 112 now.',
      ]);
    });

    it('checks the number before sending something that is not danger', async () => {
      const phone = newPhone();
      script(...pothole);
      const [, question] = await say(phone, 'urgent, a big pothole');
      expect(question).toBe(CHAT.askNameToSend);
      await say(phone, 'Ramesh Jadhav');
      const [verified, review] = await say(phone, codeFor(phone));
      expect(verified).toContain('Thank you, Ramesh Jadhav');
      expect(review).toContain('Large pothole near the bus stand');
      await say(phone, '1');
      const [item] = await ownedBy(phone);
      expect(item.submittedAt).not.toBeNull();
      expect(await sentFrom(phone)).toEqual([]);
    });

    it('lets nobody else answer the question', async () => {
      const phone = newPhone();
      script(...threat);
      await say(phone, 'A man is threatening me with a knife');
      const quotedId = ctx.whatsapps.at(-1)!.id;
      expect(await say(newPhone(), '1', { quotedId })).toEqual([CHAT.askName]);
      expect(await sentFrom(phone)).toEqual([]);
    });
  });

  describe('on the website', () => {
    const guestDraft = async (categoryId: string) => {
      const started = await http()
        .post(`${API}/conversations`)
        .send({ language: 'EN' })
        .expect(201);
      const guest = started.headers['set-cookie'][0].split(';')[0];
      const { id: conversationId } = started.body as { id: string };
      const created = await http()
        .post(`${API}/grievances`)
        .set('Cookie', guest)
        .send({
          clientSubmissionId: randomUUID(),
          conversationId,
          categoryId,
          taluka: 'Nanded',
          description: 'A man is threatening me with a knife',
        })
        .expect(201);
      return { guest, draft: created.body as CaseDetail };
    };
    const send = (cookie: string, id: string, body: object) =>
      http()
        .post(`${API}/grievances/${id}/submit-urgent`)
        .set('Cookie', cookie)
        .send({ draftVersion: 1, ...body });

    it('needs only a number, and signing in brings the case along', async () => {
      const phone = newPhone();
      const { guest, draft } = await guestDraft(THREAT);
      expect(draft).toMatchObject({ veryUrgent: true, readyToSubmit: true });
      await send(guest, draft.id, {}).expect(400);
      await send(guest, draft.id, { phone, draftVersion: 9 }).expect(409);
      const sent = await send(guest, draft.id, { phone }).expect(200);
      const { reference } = sent.body as CaseDetail;
      expect(reference).toMatch(/^SAM-/);
      const again = await send(guest, draft.id, { phone }).expect(200);
      expect((again.body as CaseDetail).reference).toBe(reference);
      expect(await alertsAbout(draft.id)).toBe(1);

      const challenge = await http()
        .post(`${API}/auth/otp/request`)
        .send({ phone })
        .expect(200);
      const { challengeId } = challenge.body as OtpChallengeResponse;
      await http()
        .post(`${API}/auth/otp/verify`)
        .set('Cookie', guest)
        .send({ phone, challengeId, code: codeFor(phone) })
        .expect(200);
      expect(await ownedBy(phone)).toMatchObject([{ id: draft.id }]);
    });

    it('refuses strangers, staff and anything that is not danger', async () => {
      const phone = newPhone();
      const { guest, draft } = await guestDraft(THREAT);
      const other = await guestDraft('C001');
      await send(other.guest, draft.id, { phone }).expect(404);
      await send(supervisor.cookie, draft.id, { phone }).expect(404);
      await send(other.guest, other.draft.id, { phone }).expect(403);
      const current = await http()
        .get(`${API}/conversations/current`)
        .set('Cookie', guest)
        .expect(200);
      expect((current.body as CurrentConversation).draft?.status).toBe('DRAFT');
    });

    it('asks for the code after three cases from one unchecked number', async () => {
      const phone = newPhone();
      for (const status of [200, 200, 200, 403]) {
        const { guest, draft } = await guestDraft(THREAT);
        await send(guest, draft.id, { phone }).expect(status);
      }
    });
  });
});
