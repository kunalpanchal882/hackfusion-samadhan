import type { MockLanguageModelV4 } from 'ai/test';
import request from 'supertest';
import { PHONE_TEXT } from '../src/constants/phone-messages.js';
import { PolicyImportService } from '../src/modules/policy/services/policy-import.service.js';
import { createTestApp } from './create-app.js';
import { PhoneCall } from './phone-call.js';
import { v1 } from './policy-fixtures.js';
import { resetDatabase } from './reset-database.js';
import { scriptedModel } from './scripted-model.js';

const EN = PHONE_TEXT.EN;
const PATH = '/api/v1/webhooks/vapi/live';
const DESCRIPTION = 'Large pothole near the bus stand';

describe('Phone calls with a live voice (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let nextPhone = 9_500_000_000;

  /** Plays Vapi with a voice that talks by itself and asks us what to say. */
  class LiveCall {
    readonly call = new PhoneCall(ctx.app, `+91${nextPhone++}`);
    messages: { role: string; message: string }[] = [];

    ask(headers = this.call.headers, args = {}) {
      return request(ctx.app.getHttpServer())
        .post(PATH)
        .set(headers)
        .send({
          message: {
            type: 'tool-calls',
            call: this.call.details,
            toolCallList: [
              { id: 'one', type: 'function', function: { arguments: args } },
            ],
            artifact: { messages: this.messages },
          },
        });
    }
    /** What we answer. The voice has not said it yet. */
    async hear(message: string): Promise<string> {
      this.messages.push(
        { role: 'user', message },
        { role: 'bot', message: 'One moment.' },
      );
      return this.answer();
    }
    async answer(): Promise<string> {
      const { body } = await this.ask().expect(200);
      expect(body.results).toHaveLength(1);
      expect(body.results[0].toolCallId).toBe('one');
      return body.results[0].result;
    }
    press(keys: string) {
      return this.hear(`User's Keypad Entry: ${keys}`);
    }
    voice(message: string) {
      this.messages.push({ role: 'bot', message });
    }
  }

  const reviewed = async () => {
    const made = new LiveCall();
    await made.call.start();
    expect(await made.press('3')).toBe(EN.start);
    ctx.model.current = scriptedModel(
      {
        call: 'save_details',
        input: {
          description: DESCRIPTION,
          categoryId: 'C001',
          taluka: 'Nanded',
          locality: 'Shivaji Nagar',
          affectedPopulation: null,
          answers: [],
        },
      },
      { call: 'show_review', input: {} },
      { say: ['Here is your complaint.'] },
    );
    const summary = await made.hear('There is a pothole');
    expect(summary).toContain(DESCRIPTION);
    expect(summary).toContain(EN.reviewKeys);
    return { made, summary };
  };
  const codes = ({ call }: LiveCall) =>
    ctx.sms.filter(({ to }) => to === call.phone);

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    await ctx.app.get(PolicyImportService).import('V1', v1, null);
  });
  afterAll(() => ctx.app.close());

  it('registers a complaint that was read aloud and confirmed with a key', async () => {
    const { made, summary } = await reviewed();
    made.voice(summary);
    expect(await made.press('1')).toContain('six digit code');
    const code = /\b\d{6}\b/.exec(codes(made)[0].body)![0];
    expect(await made.press(code)).toContain('Your complaint is registered');
  });

  it('keeps every digit of a code that is typed while it works', async () => {
    const { made, summary } = await reviewed();
    made.voice(summary);
    await made.press('1');
    const code = /\b\d{6}\b/.exec(codes(made)[0].body)![0];
    const answers = await Promise.all(
      [code.slice(0, 2), code.slice(2, 4), code.slice(4)].map(
        async (part, index) => {
          await new Promise((resolve) => setTimeout(resolve, index * 4));
          return made.press(part);
        },
      ),
    );
    expect(answers.join(' ')).toContain('Your complaint is registered');
  });

  it('does not take a spoken yes, which people also say while they listen', async () => {
    const { made, summary } = await reviewed();
    made.voice(summary);
    expect(await made.hear('Yes')).toBe(EN.reviewKeys);
    expect(codes(made)).toEqual([]);
    expect(await made.press('1')).toContain('six digit code');
  });

  it('reads the complaint again when the voice left it out', async () => {
    const { made, summary } = await reviewed();
    made.voice('I noted your road problem. Press 1 to send it.');
    expect(await made.press('1')).toContain(DESCRIPTION);
    expect(codes(made)).toEqual([]);
    made.voice(summary);
    expect(await made.press('1')).toContain('six digit code');
  });

  it('ignores what the model claims, and repeats its answer without news', async () => {
    const { made, summary } = await reviewed();
    made.voice(summary);
    const { body } = await made
      .ask(undefined, { keys: '1', confirmed: true })
      .expect(200);
    expect(body.results[0].result).toBe(summary);
    expect(codes(made)).toEqual([]);
  });

  describe('language', () => {
    const promptOf = () => {
      const model = ctx.model.current as MockLanguageModelV4;
      return JSON.stringify(model.doStreamCalls.at(-1)!.prompt);
    };

    it('follows the keys, also after an unclear word and a wrong key', async () => {
      const made = new LiveCall();
      await made.call.start();
      ctx.model.current = scriptedModel({ say: ['पुन्हा सांगाल का?'] });
      await made.hear('माझुरे गळनं?');
      expect(promptOf()).not.toContain('The citizen chose');
      expect(await made.press('1')).toBe(PHONE_TEXT.MR.start);
      expect(await made.press('2')).toBe(PHONE_TEXT.HI.start);
    });

    it('stays when the words look like another one, and changes when asked', async () => {
      const made = new LiveCall();
      await made.call.start();
      expect(await made.press('2')).toBe(PHONE_TEXT.HI.start);
      ctx.model.current = scriptedModel({ say: ['कहाँ?'] });
      await made.hear('आमच्या गल्लीत पाणी येत नाही');
      expect(promptOf()).toContain('The citizen chose Hindi');
      ctx.model.current = scriptedModel({ say: ['Where is it?'] });
      await made.hear('Please speak in English');
      expect(promptOf()).toContain('The citizen chose English');
    });

    it('is not changed by a digit that answers a question', async () => {
      const { made } = await reviewed();
      await made.press('2');
      ctx.model.current = scriptedModel({ say: ['Thank you.'] });
      expect(await made.press('1')).toBe('Thank you.');
      expect(promptOf()).toContain('The citizen chose English');
    });
  });

  it('needs the token of the call', async () => {
    const [mine, other] = [new LiveCall(), new LiveCall()];
    await mine.call.start();
    await other.call.start();
    await mine.ask({}).expect(401);
    await mine.ask(other.call.headers).expect(401);
  });
});
