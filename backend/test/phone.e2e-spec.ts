import type { MockLanguageModelV4 } from 'ai/test';
import request from 'supertest';
import { PHONE_TEXT } from '../src/constants/phone-messages.js';
import { PolicyImportService } from '../src/modules/policy/services/policy-import.service.js';
import { createTestApp } from './create-app.js';
import { PhoneCall, VAPI_SECRET } from './phone-call.js';
import { v1 } from './policy-fixtures.js';
import { resetDatabase } from './reset-database.js';
import { type ScriptStep, scriptedModel } from './scripted-model.js';
import { signedIn } from './staff-session.js';

const EN = PHONE_TEXT.EN;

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
  { say: ['Here is your complaint.'] },
];

describe('Phone calls (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let nextPhone = 9_400_000_000;
  const newPhone = () => `+91${nextPhone++}`;
  const script = (...steps: ScriptStep[]) => {
    ctx.model.current = scriptedModel(...steps);
  };
  const call = async (phone: string | null = newPhone()) => {
    const started = new PhoneCall(ctx.app, phone);
    await started.start();
    return started;
  };
  /** A call in English that has just heard its complaint. */
  const reviewed = async (phone?: string | null) => {
    const started = await call(phone);
    await started.press('3');
    script(...complaint);
    expect(await started.say('There is a pothole')).toContain(EN.reviewKeys);
    return started;
  };
  const sessionOf = ({ id }: PhoneCall) =>
    ctx.prisma.callSession.findFirstOrThrow({
      where: { providerCallId: id },
      include: { conversation: { include: { messages: true } } },
    });
  const casesOf = async (made: PhoneCall) => {
    const { conversationId } = await sessionOf(made);
    return ctx.prisma.grievance.findMany({
      where: { identity: { conversationId } },
    });
  };
  const codeFor = ({ phone }: PhoneCall) =>
    /\b\d{6}\b/.exec(ctx.sms.findLast(({ to }) => to === phone)!.body)![0];
  const wrong = (code: string) => (code === '111111' ? '222222' : '111111');

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    await ctx.app.get(PolicyImportService).import('V1', v1, null);
  });
  beforeEach(() => {
    ctx.whatsapp.state = 'connected';
    ctx.model.current = null;
    ctx.speech.available = true;
    ctx.speech.failing = false;
  });
  afterAll(() => ctx.app.close());

  describe('voice', () => {
    const speak = (
      made: PhoneCall,
      text: string,
      headers = made.headers,
      sampleRate = 24_000,
    ) =>
      request(ctx.app.getHttpServer())
        .post('/api/v1/webhooks/vapi/voice')
        .set(headers)
        .send({
          message: {
            type: 'voice-request',
            text,
            sampleRate,
            call: made.details,
          },
        });

    it('is ours when it is set up, with Azure behind it', async () => {
      const made = new PhoneCall(ctx.app, newPhone());
      const { voice, model } = await made.start();
      expect(voice).toMatchObject({
        provider: 'custom-voice',
        server: { headers: model.headers },
        fallbackPlan: { voices: [{ provider: 'azure' }] },
      });
      expect(voice.server!.url).toMatch(/\/api\/v1\/webhooks\/vapi\/voice$/);

      ctx.speech.available = false;
      const plain = await new PhoneCall(ctx.app, newPhone()).start();
      expect(plain.voice.provider).toBe('azure');
    });

    it('reads the greeting in three languages, then in the one that was chosen', async () => {
      const made = new PhoneCall(ctx.app, newPhone());
      const { firstMessage } = await made.start();
      const greeting = await speak(made, firstMessage).expect(200);
      expect((greeting.body as Buffer).toString()).toBe('[MR][HI][EN]');

      await made.press('2');
      const reply = await speak(made, 'S A M, 2 0 2 6.').expect(200);
      expect((reply.body as Buffer).toString()).toBe('[HI]');
    });

    it('needs the token of the call and answers an error when it fails', async () => {
      const [mine, other] = [await call(), await call()];
      await speak(mine, 'नमस्कार', {}).expect(401);
      await speak(mine, 'नमस्कार', other.headers).expect(401);
      await speak(mine, 'नमस्कार', mine.headers, 44_100).expect(400);
      ctx.speech.failing = true;
      await speak(mine, 'नमस्कार').expect(502);
    });
  });

  describe('Vapi', () => {
    it('is refused without the secret or with the token of another call', async () => {
      const [mine, other] = [await call(), await call()];
      const ask = { type: 'assistant-request' };
      await mine.event(ask, {}).expect(401);
      await mine.event(ask, { authorization: 'Bearer wrong' }).expect(401);
      await mine
        .event({ type: 'status-update', status: 'ended' }, other.headers)
        .expect(401);
      const turn = (body: object, headers: Record<string, string>) =>
        request(ctx.app.getHttpServer())
          .post('/api/v1/webhooks/vapi/llm/chat/completions')
          .set(headers)
          .send({ messages: [], ...body });
      await turn({ call: mine.details }, {}).expect(401);
      await turn({ call: mine.details }, other.headers).expect(401);
      // Naming the right call beside the wrong one does not help.
      await turn(
        { call: mine.details, message: { call: other.details } },
        other.headers,
      ).expect(401);
      expect(await sessionOf(mine)).toMatchObject({ endedAt: null });
    });

    it('may send null for everything it does not know, as real calls do', async () => {
      const made = new PhoneCall(ctx.app, null);
      const unset = { customer: null, phoneNumber: null };
      const call = { id: made.id, ...unset };
      const send = (
        path: string,
        body: object,
        headers: Record<string, string>,
      ) =>
        request(ctx.app.getHttpServer())
          .post(`/api/v1/webhooks/vapi${path}`)
          .set(headers)
          .send(body)
          .expect(200);
      const event = { call, ...unset, status: null, endedReason: null };
      const { body } = await send(
        '',
        { message: { ...event, type: 'assistant-request' } },
        { authorization: `Bearer ${VAPI_SECRET}` },
      );
      const { headers } = body.assistant.model;
      const messages = [
        { role: 'assistant', content: null },
        { role: 'user', content: [{ text: null }, { text: '3' }] },
      ];
      await send(
        '/llm/chat/completions',
        { call, ...unset, messages },
        headers,
      );
      await send('', { message: { ...event, type: 'status-update' } }, headers);
    });

    it('never receives the secret back, and is told to keep nothing', async () => {
      const assistant = await new PhoneCall(ctx.app, newPhone()).start();
      expect(JSON.stringify(assistant)).not.toContain(VAPI_SECRET);
      expect(assistant).toMatchObject({
        artifactPlan: {
          recordingEnabled: false,
          transcriptPlan: { enabled: false },
        },
      });
    });

    it('may repeat events or send them late', async () => {
      const made = new PhoneCall(ctx.app, newPhone());
      await Promise.all([made.start(), made.start()]);
      await made.start();
      expect(
        await ctx.prisma.callSession.count({
          where: { providerCallId: made.id },
        }),
      ).toBe(1);
      await made.status('in-progress');
      expect((await sessionOf(made)).status).toBe('IN_PROGRESS');
      await made.status('ended', 'silence-timed-out');
      const ended = await sessionOf(made);
      expect(ended.status).toBe('DISCONNECTED');
      await made.status('ended', 'customer-ended-call');
      await made.status('in-progress');
      expect(await sessionOf(made)).toMatchObject({
        status: ended.status,
        endedAt: ended.endedAt,
      });
      expect(await made.say('Hello?')).toBe('');
    });

    it('may send a very long call', async () => {
      const made = await call();
      await made.press('3');
      made.messages.unshift({ role: 'system', content: 'x'.repeat(500_000) });
      script({ say: ['Still here.'] });
      expect(await made.say('Hello')).toBe('Still here.');
    });
  });

  it('takes a complaint, checks the phone by keypad and registers it once', async () => {
    const made = await reviewed();
    const model = ctx.model.current as MockLanguageModelV4;
    expect(await made.press('1')).toContain('six digit code');
    const code = codeFor(made);
    expect(await made.say(`It is ${code}`)).toBe(EN.codeOnKeypad);
    expect(await made.press('9*')).toBe(EN.codeOnKeypad);
    expect(await made.press(code.slice(0, 4))).toContain('Digits left: 2');
    const done = await made.press(code.slice(4));
    const [item, ...others] = await casesOf(made);
    expect(others).toEqual([]);
    expect(item.submittedAt).not.toBeNull();
    expect(done).toContain(item.reference!.split('-')[2].split('').join(' '));
    expect(done).toContain(EN.offerUpdates);

    const user = await ctx.prisma.user.findUniqueOrThrow({
      where: { phone: made.phone! },
      include: { sessions: true },
    });
    expect(user.phoneVerifiedAt).not.toBeNull();
    expect(user.sessions).toEqual([]);
    expect(
      await ctx.prisma.confirmationRequest.findFirstOrThrow({
        where: { grievanceId: item.id },
        include: { responseMessage: true },
      }),
    ).toMatchObject({
      channel: 'PHONE_CALL',
      status: 'CONFIRMED',
      recipientId: user.id,
      responseMessage: { content: '1', type: 'KEYPAD' },
    });

    expect(await made.press('1')).toBe(EN.updatesOn);
    expect(
      await ctx.prisma.notificationPreference.findFirst({
        where: { userId: user.id, channel: 'WHATSAPP' },
      }),
    ).toMatchObject({ enabled: true });

    // The code stays between the caller and us.
    const { conversation, whatsappConsentAt } = await sessionOf(made);
    expect(whatsappConsentAt).not.toBeNull();
    const kept = JSON.stringify([conversation, model.doStreamCalls]);
    expect(kept).not.toContain(code);
    expect(kept).not.toContain(code.slice(0, 4));
  });

  it('continues on WhatsApp as the same draft', async () => {
    const made = await reviewed();
    expect(await made.press('4')).toBe(EN.moved);
    const [draft] = await casesOf(made);
    expect(ctx.whatsapps.at(-1)?.to).toBe(made.phone);
    await made.status('ended', 'customer-ended-call');

    script({ say: ['Send me a photo.'] });
    await ctx.whatsapp.receive(made.phone!, 'I have a photo');
    await ctx.whatsapp.receive(made.phone!, 'Sunita Patil');
    await ctx.whatsapp.receive(made.phone!, codeFor(made));
    expect(ctx.whatsapps.at(-1)?.body).toBe('Send me a photo.');
    const { conversation } = await sessionOf(made);
    expect(conversation.messages.map(({ channel }) => channel)).toContain(
      'WHATSAPP',
    );
    expect(await casesOf(made)).toMatchObject([
      { id: draft.id, status: 'DRAFT' },
    ]);
  });

  it('sends a WhatsApp message only after a yes', async () => {
    const made = await call();
    await made.press('3');
    const offer: ScriptStep[] = [
      { call: 'offer_whatsapp', input: {} },
      { say: ['You can add a photo there.'] },
    ];
    script(...offer, ...offer);
    const before = ctx.whatsapps.length;
    expect(await made.say('Can I send a photo?')).toContain(EN.offerContinue);
    expect(await made.say('No.')).toBe(EN.declined);
    expect(ctx.whatsapps).toHaveLength(before);
    await made.say('Actually, I want that');
    expect(await made.say('Yes')).toBe(EN.moved);
    expect(ctx.whatsapps).toHaveLength(before + 1);
  });

  it('gives a repeated request the same answer, without doing it again', async () => {
    const made = await reviewed();
    await made.press('1');
    const done = await made.press(codeFor(made));
    made.messages.pop();
    expect(await made.send()).toBe(done);
    expect(await casesOf(made)).toHaveLength(1);
  });

  it('does not take a yes to a summary that was cut off', async () => {
    const made = await call();
    await made.press('3');
    script(...complaint, { say: ['Do you want to hear it again?'] });
    made.messages.push({ role: 'user', content: 'There is a pothole' });
    await made.send();
    // Our answer is missing here, so the caller never heard it.
    expect(await made.press('1')).toBe('Do you want to hear it again?');
    expect(await casesOf(made)).toMatchObject([{ status: 'DRAFT' }]);
  });

  it('reads the complaint again when it changed before the yes', async () => {
    const phone = newPhone();
    const made = await reviewed(phone);
    const [draft] = await casesOf(made);
    await ctx.prisma.grievance.update({
      where: { id: draft.id },
      data: { locality: 'Vazirabad', draftVersion: { increment: 1 } },
    });
    await made.press('1');
    const again = await made.press(codeFor(made));
    expect(again).toContain(EN.changed);
    expect(again).toContain('Vazirabad');
    expect(await casesOf(made)).toMatchObject([{ status: 'DRAFT' }]);
    await made.press('1');
    expect((await casesOf(made))[0].submittedAt).not.toBeNull();
  });

  it('stops after three wrong codes, or when asked', async () => {
    const made = await reviewed();
    await made.press('1');
    const bad = wrong(codeFor(made));
    expect(await made.press(bad)).toBe(EN.codeWrong);
    expect(await made.press(bad)).toBe(EN.codeWrong);
    expect(await made.press(bad)).toBe(EN.codeFailed);
    expect(await made.press(codeFor(made))).toBe(EN.keysUnclear);

    const other = await reviewed();
    await other.press('1');
    expect(await other.press('0')).toBe(EN.codeStopped);
    for (const each of [made, other]) {
      expect(await casesOf(each)).toMatchObject([{ status: 'DRAFT' }]);
    }
  });

  it('asks a caller with a hidden number to type one', async () => {
    const made = await reviewed(null);
    expect(made.messages.at(-1)?.content).not.toContain(EN.reviewWhatsApp);
    expect(await made.press('4')).toBe(EN.keysUnclear);
    const typed = newPhone();
    expect(await made.press('1')).toBe(EN.askNumber);
    expect(await made.say('nine eight')).toBe(EN.numberOnKeypad);
    expect(await made.press('12345')).toContain('Digits left: 5');
    expect(await made.press('12345')).toBe(EN.numberUnclear);
    expect(await made.press(typed.slice(3))).toContain('six digit code');
    const code = /\d{6}/.exec(ctx.sms.findLast(({ to }) => to === typed)!.body);
    expect(await made.press(code![0])).toContain('registered');
    const { id } = await ctx.prisma.user.findUniqueOrThrow({
      where: { phone: typed },
    });
    expect(
      await ctx.prisma.grievance.findMany({
        where: { identity: { conversation: { citizenId: id } } },
      }),
    ).toMatchObject([{ source: 'PHONE_CALL' }]);
  });

  it('tells about earlier complaints only after the phone is checked', async () => {
    const phone = newPhone();
    const first = await reviewed(phone);
    await first.press('1');
    await first.press(codeFor(first));
    const [{ reference }] = await casesOf(first);
    // A new code is allowed only after a while.
    await ctx.prisma.otpChallenge.updateMany({
      data: { createdAt: new Date(Date.now() - 120_000) },
    });

    const second = await call(phone);
    await second.press('3');
    script(
      { call: 'check_my_complaints', input: {} },
      { say: ['I will check your phone first.'] },
      { call: 'check_my_complaints', input: {} },
      { say: ['It is with the road department.'] },
    );
    const model = ctx.model.current as MockLanguageModelV4;
    expect(await second.say('Where is my complaint?')).toContain(
      'six digit code',
    );
    expect(JSON.stringify(model.doStreamCalls)).not.toContain(reference);
    expect(await second.press(codeFor(second))).toContain(
      'It is with the road department.',
    );
    expect(JSON.stringify(model.doStreamCalls)).toContain(reference);
  });

  it('never opens a staff account', async () => {
    const admin = await signedIn(ctx.app, 'ADMIN');
    const phone = newPhone();
    await ctx.prisma.user.update({
      where: { id: admin.user.id },
      data: { phone, phoneVerifiedAt: new Date() },
    });
    const made = await reviewed(phone);
    await made.press('1');
    expect(await made.press(codeFor(made))).toBe(EN.codeWrong);
    expect((await sessionOf(made)).conversation.citizenId).toBeNull();
  });
});
