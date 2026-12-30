import { parseEnv } from '../config/env.js';
import { type EmailMessage, EmailJsSender } from './email/email.sender.js';
import { TwilioSmsSender } from './sms/sms.sender.js';

const env = parseEnv({
  DATABASE_URL: 'x',
  AUTH_SECRET: 'x'.repeat(32),
  SMS_DRIVER: 'twilio',
  TWILIO_ACCOUNT_SID: 'AC1',
  TWILIO_API_KEY: 'SK1',
  TWILIO_API_SECRET: 'secret',
  TWILIO_FROM: '+15005550006',
  EMAIL_DRIVER: 'emailjs',
  EMAILJS_SERVICE_ID: 's',
  EMAILJS_TEMPLATE_ID: 't',
  EMAILJS_PUBLIC_KEY: 'pub',
  EMAILJS_PRIVATE_KEY: 'priv',
});

describe('provider requests', () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sends an SMS through Twilio', async () => {
    fetchMock.mockResolvedValue(Response.json({ sid: 'SM1' }, { status: 201 }));
    await expect(
      new TwilioSmsSender(env).send({ to: '+919000000000', body: 'नमस्ते' }),
    ).resolves.toEqual({ providerMessageId: 'SM1' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(
      'https://api.twilio.com/2010-04-01/Accounts/AC1/Messages.json',
    );
    expect(Object.fromEntries(init!.body as URLSearchParams)).toEqual({
      To: '+919000000000',
      From: '+15005550006',
      Body: 'नमस्ते',
    });
  });

  it('keeps the phone number out of a Twilio error', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ code: 21608, message: '+919000000000' }, { status: 400 }),
    );
    await expect(
      new TwilioSmsSender(env).send({ to: '+919000000000', body: 'x' }),
    ).rejects.toThrow('Twilio rejected the SMS (HTTP 400, code 21608)');
  });

  it('spaces EmailJS sends and recovers after a failure', async () => {
    const times: number[] = [];
    fetchMock.mockImplementation(() => {
      times.push(Date.now());
      return Promise.resolve(
        new Response('OK', { status: times.length === 1 ? 422 : 200 }),
      );
    });
    const sender = new EmailJsSender(env);
    const email: EmailMessage = {
      to: 'a@b.c',
      language: 'EN',
      tone: 'good',
      subject: 'Fixed',
      body: 'It is done.',
      next: { label: 'Next', text: 'Look at it.' },
      facts: [{ label: 'Number', value: 'SAM-1' }],
      button: { text: 'Open', url: 'https://x.test/1' },
      footer: 'Why you get this.',
    };
    const [first, second] = await Promise.allSettled([
      sender.send(email),
      sender.send(email),
    ]);
    expect([first.status, second.status]).toEqual(['rejected', 'fulfilled']);
    expect(times[1] - times[0]).toBeGreaterThanOrEqual(1_000);
    expect(JSON.parse(fetchMock.mock.calls[0][1]!.body as string)).toEqual({
      service_id: 's',
      template_id: 't',
      user_id: 'pub',
      accessToken: 'priv',
      template_params: {
        to_email: 'a@b.c',
        subject: 'Fixed',
        message:
          'It is done.\n\nNumber: SAM-1\n\nNext: Look at it.\n\nOpen:\nhttps://x.test/1\n\nWhy you get this.',
        language: 'en',
        accent: '#18794e',
        body: 'It is done.',
        has_facts: true,
        facts: [{ label: 'Number', value: 'SAM-1' }],
        next_label: 'Next',
        next_step: 'Look at it.',
        button_text: 'Open',
        button_url: 'https://x.test/1',
        footer: 'Why you get this.',
      },
    });
  });
});
