import { parseEnv } from './env.js';

const base = {
  DATABASE_URL: 'postgresql://localhost/x',
  AUTH_SECRET: 'x'.repeat(32),
};

describe('parseEnv', () => {
  it('applies defaults and treats blank values as unset', () => {
    expect(parseEnv({ ...base, SMS_DRIVER: '' })).toMatchObject({
      PORT: 3001,
      SMS_DRIVER: 'mock',
      OTP_ALLOWED_PREFIXES: ['+91'],
    });
  });

  it('names missing provider settings without printing values', () => {
    const parse = () =>
      parseEnv({
        ...base,
        SMS_DRIVER: 'twilio',
        TWILIO_API_SECRET: 'very-secret',
      });
    expect(parse).toThrow(/TWILIO_ACCOUNT_SID/);
    expect(parse).toThrow(/TWILIO_FROM/);
    expect(parse).not.toThrow(/very-secret/);
  });

  it('refuses mock drivers in production', () => {
    expect(() => parseEnv({ ...base, NODE_ENV: 'production' })).toThrow(
      /mock driver is not allowed/,
    );
  });

  it('rejects a short secret', () => {
    expect(() => parseEnv({ ...base, AUTH_SECRET: 'short' })).toThrow(
      /AUTH_SECRET/,
    );
  });
});
