import { randomUUID } from 'node:crypto';
import type { CurrentConversation } from '@hackfusion/shared';
import { MockTranscriptionModelV4 } from 'ai/test';
import request from 'supertest';
import { WHATSAPP_TEXT } from '../src/constants/whatsapp-messages.js';
import { NotificationWorkerService } from '../src/modules/notifications/services/notification-worker.service.js';
import { PolicyImportService } from '../src/modules/policy/services/policy-import.service.js';
import { ResolutionsService } from '../src/modules/cases/services/resolutions.service.js';
import { createTestApp } from './create-app.js';
import { v1 } from './policy-fixtures.js';
import { resetDatabase } from './reset-database.js';
import { type ScriptStep, scriptedModel } from './scripted-model.js';
import { signedIn } from './staff-session.js';
import { scene } from './synthetic-photo.js';
import { submitCase } from './submitted-case.js';

const API = '/api/v1';
const EN = WHATSAPP_TEXT.EN;
type Person = Awaited<ReturnType<typeof signedIn>> & { phone: string };

const complaint: ScriptStep[] = [
  {
    call: 'save_details',
    input: {
      description: 'Large pothole near the bus stand',
      categoryId: 'C001',
      taluka: 'Nanded',
      locality: 'Shivaji Nagar',
      affectedPopulation: null,
      answers: [],
    },
  },
  { call: 'show_review', input: {} },
  { say: ['Please check the summary.'] },
];

describe('WhatsApp (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let citizen: Person;
  let nextPhone = 9_300_000_000;
  const http = () => request(ctx.app.getHttpServer());
  const newPhone = () => `+91${nextPhone++}`;
  const newCitizen = async (): Promise<Person> => {
    const person = await signedIn(ctx.app, 'CITIZEN');
    const phone = newPhone();
    await ctx.prisma.user.update({
      where: { id: person.user.id },
      data: { phone, phoneVerifiedAt: new Date() },
    });
    return { ...person, phone };
  };
  const script = (...steps: ScriptStep[]) => {
    ctx.model.current = scriptedModel(...steps);
  };
  /** Sends one message and returns what came back. */
  const say = async (
    phone: string,
    text: string | null,
    extra: Parameters<typeof ctx.whatsapp.receive>[2] = {},
  ) => {
    const before = ctx.whatsapps.length;
    await ctx.whatsapp.receive(phone, text, extra);
    return ctx.whatsapps.slice(before).map(({ body }) => body);
  };
  const casesOf = ({ user }: Person) =>
    ctx.prisma.grievance.findMany({
      where: { identity: { conversation: { citizenId: user.id } } },
      include: { attachments: true, resolutions: true },
      orderBy: { createdAt: 'asc' },
    });
  const conversationOnWeb = async (cookie: string) => {
    const response = await http()
      .get(`${API}/conversations/current`)
      .set('Cookie', cookie)
      .expect(200);
    return response.body as CurrentConversation;
  };
  const startUpdates = (person: Person) => say(person.phone, 'START');

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    await ctx.app.get(PolicyImportService).import('V1', v1, null);
  });
  beforeEach(async () => {
    citizen = await newCitizen();
    ctx.whatsapp.state = 'connected';
    ctx.model.current = null;
    ctx.transcription.current = null;
  });
  afterAll(() => ctx.app.close());

  describe('a complaint', () => {
    it('is prepared, confirmed with 1 and registered once', async () => {
      script(...complaint);
      const [answer, review] = await say(citizen.phone, 'Pothole');
      expect(answer).toBe('Please check the summary.');
      expect(review).toContain('Large pothole near the bus stand');
      expect(review).toContain('Reply *1* to send it');

      const [done] = await say(citizen.phone, '1');
      const [item, ...others] = await casesOf(citizen);
      expect(others).toEqual([]);
      expect(item.submittedAt).not.toBeNull();
      expect(done).toContain(item.reference);
      expect(done).toContain('Reply *START*');
      const confirmation =
        await ctx.prisma.confirmationRequest.findFirstOrThrow({
          where: { grievanceId: item.id },
          include: { responseMessage: true },
        });
      expect(confirmation).toMatchObject({
        status: 'CONFIRMED',
        responseMessage: { content: '1', channel: 'WHATSAPP' },
      });
    });

    it('ignores a message that WhatsApp delivers twice', async () => {
      script(...complaint);
      const id = randomUUID();
      const [first, second] = await Promise.all([
        say(citizen.phone, 'Pothole', { id }),
        ctx.whatsapp.receive(citizen.phone, 'Pothole', { id }),
      ]);
      expect(first).toHaveLength(2);
      expect(second).toBeUndefined();
      expect(await say(citizen.phone, 'Pothole', { id })).toEqual([]);
      expect(await casesOf(citizen)).toHaveLength(1);
    });

    it('shows a new summary when the draft changed on the website', async () => {
      script(...complaint);
      await say(citizen.phone, 'Pothole');
      const [draft] = await casesOf(citizen);
      await http()
        .patch(`${API}/grievances/${draft.id}/draft`)
        .set('Cookie', citizen.cookie)
        .send({ locality: 'Vazirabad' })
        .expect(200);
      const [changed, review] = await say(citizen.phone, '1');
      expect(changed).toBe(EN.changed);
      expect(review).toContain('Vazirabad');
      expect((await casesOf(citizen))[0].submittedAt).toBeNull();
      await say(citizen.phone, '१');
      expect((await casesOf(citizen))[0].submittedAt).not.toBeNull();
    });

    it('can be changed or cancelled', async () => {
      script(...complaint, ...complaint.slice(1));
      await say(citizen.phone, 'Pothole');
      expect(await say(citizen.phone, '2')).toEqual([EN.edit]);
      const [, review] = await say(citizen.phone, 'Nothing, show it again');
      expect(review).toContain('Reply *1* to send it');
      expect(await say(citizen.phone, '3')).toEqual([EN.cancelled]);
      expect((await casesOf(citizen))[0].status).toBe('CANCELLED');
    });

    it('continues the draft from the website, and the website sees the rest', async () => {
      const web = await http()
        .post(`${API}/conversations`)
        .set('Cookie', citizen.cookie)
        .send({ language: 'EN' })
        .expect(201);
      const { id } = web.body as { id: string };
      await http()
        .post(`${API}/conversations/${id}/handoff/whatsapp`)
        .set('Cookie', citizen.cookie)
        .expect(204);
      expect(ctx.whatsapps.at(-1)).toMatchObject({
        to: citizen.phone,
        body: EN.handoff,
      });
      script(...complaint);
      await say(citizen.phone, 'Pothole');
      const { conversation, messages, draft } = await conversationOnWeb(
        citizen.cookie,
      );
      expect(conversation?.id).toBe(id);
      expect(messages.map(({ content }) => content)).toEqual([
        'Pothole',
        'Please check the summary.',
      ]);
      expect(draft?.locality).toBe('Shivaji Nagar');
      const stranger = await newCitizen();
      await http()
        .post(`${API}/conversations/${id}/handoff/whatsapp`)
        .set('Cookie', stranger.cookie)
        .expect(404);
    });
  });

  describe('someone new', () => {
    const codeFor = (phone: string) => {
      const sent = ctx.sms.findLast(({ to }) => to === phone);
      return /\d{6}/.exec(sent!.body)![0];
    };
    const accountOf = (phone: string) =>
      ctx.prisma.user.findUnique({ where: { phone } });
    const complaints = async (phone: string) => {
      const user = await accountOf(phone);
      return ctx.prisma.grievance.findMany({
        where: { identity: { conversation: { citizenId: user!.id } } },
      });
    };

    it('gives a name and a code first, then the first message is answered', async () => {
      const phone = newPhone();
      expect(await say(phone, 'Pothole at the bus stand')).toEqual([
        EN.askName,
      ]);
      expect(await say(phone, 'the road is broken near my house')).toEqual([
        EN.nameUnclear,
      ]);
      const [sent] = await say(phone, 'Sunita Patil');
      expect(sent).toContain(`ending in ${phone.slice(-4)}`);
      expect(await say(phone, '000')).toEqual([EN.codeWrong]);
      expect(await accountOf(phone)).toBeNull();

      script(...complaint);
      const [verified, , review] = await say(phone, codeFor(phone));
      expect(verified).toContain('Thank you, Sunita Patil');
      expect(review).toContain('Large pothole near the bus stand');
      await say(phone, '1');
      expect(await complaints(phone)).toMatchObject([
        { status: 'ASSIGNED', source: 'WHATSAPP' },
      ]);
      expect(await accountOf(phone)).toMatchObject({
        name: 'Sunita Patil',
        role: 'CITIZEN',
        phoneVerifiedAt: expect.any(Date) as Date,
      });
      // The code and the words before it are stored nowhere.
      const saved = await ctx.prisma.message.findMany({
        where: { content: { contains: codeFor(phone) } },
      });
      expect(saved).toEqual([]);
    });

    it('cannot send a file or read complaints before that', async () => {
      const phone = newPhone();
      expect(await say(phone, 'status')).toEqual([EN.askName]);
      const photo = await scene(1).jpeg().toBuffer();
      const file = {
        name: 'a.jpg',
        voiceNote: false,
        sizeBytes: photo.length,
        download: () => Promise.resolve(photo),
      };
      const before = await ctx.prisma.attachment.count();
      expect(await say(phone, null, { file })).toEqual([EN.verifyFirst]);
      expect(await ctx.prisma.attachment.count()).toBe(before);
      expect(await say(phone, 'मराठी')).toEqual([WHATSAPP_TEXT.MR.language]);
      expect(await say(phone, 'x1')).toEqual([WHATSAPP_TEXT.MR.nameUnclear]);
    });

    it('types the number when WhatsApp hides it, and is known afterwards', async () => {
      const chat = { chatId: `${randomUUID()}@lid`, phone: null };
      const typed = newPhone();
      await say(typed, 'hello', chat);
      expect(await say(typed, 'Ramesh', chat)).toEqual([EN.askNumber]);
      expect(await say(typed, '12345', chat)).toEqual([EN.numberUnclear]);
      await say(typed, typed.slice(3), chat);
      const [verified] = await say(typed, codeFor(typed), chat);
      expect(verified).toContain('Thank you, Ramesh');
      expect(await say(typed, 'status', chat)).toEqual([EN.statusNone]);
      // Another chat gains nothing from it.
      const other = { chatId: `${randomUUID()}@lid`, phone: null };
      expect(await say(typed, 'status', other)).toEqual([EN.askName]);
    });

    it('never opens a staff account, and a disabled citizen gets no answer', async () => {
      const phone = newPhone();
      const admin = await signedIn(ctx.app, 'ADMIN');
      await ctx.prisma.user.update({
        where: { id: admin.user.id },
        data: { phone, phoneVerifiedAt: new Date() },
      });
      await say(phone, 'status');
      await say(phone, 'Admin Person');
      expect(await say(phone, codeFor(phone))).toEqual([EN.codeWrong]);
      await ctx.prisma.user.update({
        where: { id: citizen.user.id },
        data: { disabledAt: new Date() },
      });
      expect(await say(citizen.phone, 'hello')).toEqual([]);
    });
  });

  describe('files', () => {
    const file = (content: Buffer, voiceNote = false) => ({
      name: 'फोटो.jpg',
      voiceNote,
      sizeBytes: content.length,
      download: () => Promise.resolve(content),
    });

    it('adds a photo to the draft', async () => {
      const photo = await scene(1).jpeg().toBuffer();
      expect(await say(citizen.phone, null, { file: file(photo) })).toEqual([
        EN.fileSaved,
      ]);
      const [draft] = await casesOf(citizen);
      expect(draft.attachments).toMatchObject([
        { purpose: 'COMPLAINT', originalName: 'फोटो.jpg' },
      ]);
    });

    it('refuses a file that is too big or not allowed', async () => {
      const big = { ...file(Buffer.from('x')), sizeBytes: 20 * 1024 * 1024 };
      const text = file(Buffer.from('not a photo'));
      for (const bad of [big, text]) {
        expect(await say(citizen.phone, null, { file: bad })).toEqual([
          EN.fileFailed,
        ]);
      }
    });

    it('answers what a voice note says, but never takes it as a command', async () => {
      // The shortest valid Ogg Opus header is enough to be recognised as audio.
      const audio = Buffer.concat([
        Buffer.from('OggS'),
        Buffer.alloc(24),
        Buffer.from('OpusHead'),
        Buffer.alloc(40),
      ]);
      const note = file(audio, true);
      expect(await say(citizen.phone, null, { file: note })).toEqual([
        EN.voiceFailed,
      ]);
      ctx.transcription.current = new MockTranscriptionModelV4({
        doGenerate: () =>
          Promise.resolve({
            text: 'stop',
            segments: [],
            language: 'en',
            durationInSeconds: 1,
            warnings: [],
            response: { timestamp: new Date(), modelId: 'fake' },
          }),
      });
      script({ say: ['What should stop?'] });
      expect(await say(citizen.phone, null, { file: note })).toEqual([
        'What should stop?',
      ]);
    });
  });

  describe('updates and resolutions', () => {
    const resolvedCase = async (person: Person, categoryId = 'C001') => {
      const item = await submitCase(ctx.app, {
        citizenId: person.user.id,
        categoryId,
        taluka: 'Nanded',
        submittedAt: new Date('2026-12-28T06:00:00Z'),
      });
      const lead = await signedIn(ctx.app, 'OFFICER', item.departmentId);
      await ctx.prisma.departmentTask.updateMany({
        where: { grievanceId: item.id },
        data: { status: 'COMPLETED', completedAt: new Date() },
      });
      await ctx.prisma.grievance.update({
        where: { id: item.id },
        data: { evidenceMode: null, assigneeId: lead.user.id },
      });
      const { user } = lead;
      await ctx.app
        .get(ResolutionsService)
        .resolve(
          { ...user, userId: user.id, sessionId: 'test' },
          item.id,
          'The road was repaired',
        );
      return item;
    };
    const deliver = async (person: Person) => {
      const before = ctx.whatsapps.length;
      await ctx.app.get(NotificationWorkerService).run();
      return ctx.whatsapps
        .slice(before)
        .filter(({ to }) => to === person.phone);
    };

    it('turns updates on and off with START and STOP', async () => {
      const enabled = () =>
        ctx.prisma.notificationPreference.findMany({
          where: { userId: citizen.user.id, enabled: true },
        });
      expect(await startUpdates(citizen)).toEqual([EN.started]);
      expect(await enabled()).toHaveLength(1);
      expect(await say(citizen.phone, 'थांबवा')).toEqual([EN.stopped]);
      expect(await enabled()).toEqual([]);
    });

    it('accepts one repair and reopens another, and asks which is meant', async () => {
      await startUpdates(citizen);
      const first = await resolvedCase(citizen);
      const second = await resolvedCase(citizen);
      const questions = await deliver(citizen);
      expect(questions).toHaveLength(2);
      expect(questions[0].body).toContain('Reply *1* if it is fixed');

      expect(await say(citizen.phone, '1')).toEqual([EN.whichOne]);
      const quoting = (reference: string | null) => ({
        quotedId: questions.find(({ body }) => body.includes(reference!))!.id,
      });
      await say(citizen.phone, '1', quoting(first.reference));
      await say(citizen.phone, '2', quoting(second.reference));
      expect((await casesOf(citizen)).map(({ status }) => status)).toEqual([
        'CLOSED',
        'REOPENED',
      ]);
      expect(await say(citizen.phone, '2', quoting(first.reference))).toEqual([
        EN.alreadyDone,
      ]);
      expect((await casesOf(citizen))[0].status).toBe('CLOSED');
    });

    it('gives a stranger nothing for a quoted message', async () => {
      await startUpdates(citizen);
      const item = await resolvedCase(citizen);
      const [question] = await deliver(citizen);
      const stranger = await newCitizen();
      script({ say: ['How can I help?'] });
      expect(await say(stranger.phone, '1', { quotedId: question.id })).toEqual(
        ['How can I help?'],
      );
      expect(
        await ctx.prisma.grievance.findUnique({ where: { id: item.id } }),
      ).toMatchObject({ status: 'RESOLVED' });
    });

    it('lists complaints, but never names a private one', async () => {
      const shown = await resolvedCase(citizen);
      const hidden = await resolvedCase(citizen);
      await ctx.prisma.grievance.update({
        where: { id: hidden.id },
        data: { sensitive: true, identityHiding: true },
      });
      const [list] = await say(citizen.phone, 'status');
      expect(list).toContain(`*${shown.reference}*\nReported fixed`);
      expect(list).toContain('private complaint');
      expect(list).not.toContain(hidden.reference);
      await startUpdates(citizen);
      for (const { body } of await deliver(citizen)) {
        expect(body).not.toContain(hidden.reference);
      }
    });
  });

  it('answers messages of one person in order', async () => {
    script({ say: ['one'] }, { say: ['two'] }, { say: ['three'] });
    const before = ctx.whatsapps.length;
    await Promise.all(
      ['a road', 'b road', 'c road'].map((text) =>
        ctx.whatsapp.receive(citizen.phone, text),
      ),
    );
    expect(ctx.whatsapps.slice(before).map(({ body }) => body)).toEqual([
      'one',
      'two',
      'three',
    ]);
  });

  it('keeps no message text in the event log', async () => {
    script({ say: ['ok'] });
    await say(citizen.phone, 'my secret street');
    const events = await ctx.prisma.inboundEvent.findMany();
    expect(JSON.stringify(events)).not.toContain('secret');
  });

  describe('the helpline account', () => {
    it('is linked only by an admin, who hears when it stops', async () => {
      const admin = await signedIn(ctx.app, 'ADMIN');
      const link = (cookie: string) =>
        http().post(`${API}/admin/whatsapp/link`).set('Cookie', cookie);
      await link(citizen.cookie).expect(403);
      const started = await link(admin.cookie).expect(201);
      expect(started.body).toMatchObject({ state: 'scan' });
      await ctx.whatsapp.lose();
      const inbox = await http()
        .get(`${API}/notifications`)
        .set('Cookie', admin.cookie)
        .expect(200);
      expect(JSON.stringify(inbox.body)).toContain('whatsapp.unlinked');
      const web = await conversationOnWeb(citizen.cookie);
      expect(web.conversation).toBeNull();
    });
  });
});
