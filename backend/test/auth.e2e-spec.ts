import type {
  AuditEntry,
  OtpChallengeResponse,
  Page,
  User,
} from '@hackfusion/shared';
import request from 'supertest';
import { CryptoService } from '../src/common/crypto.service.js';
import { createTestApp } from './create-app.js';

const API = '/api/v1';
const PASSWORD = 'correct horse battery';

describe('Sign-in and roles (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let nextPhone = 9_000_000_000;
  const http = () => request(ctx.app.getHttpServer());
  const newPhone = () => `+91${nextPhone++}`;

  // A fresh app per test also resets the in-memory rate limits.
  beforeEach(async () => {
    ctx = await createTestApp();
  });
  afterEach(() => ctx.app.close());

  async function sendCode(phone: string) {
    const response = await http()
      .post(`${API}/auth/otp/request`)
      .send({ phone })
      .expect(200);
    const code = /\d{6}/.exec(ctx.sms[ctx.sms.length - 1].body)![0];
    return {
      challengeId: (response.body as OtpChallengeResponse).challengeId,
      phone,
      code,
    };
  }
  const verify = (body: object) =>
    http().post(`${API}/auth/otp/verify`).send(body);
  const wrong = (code: string) => (code === '000000' ? '111111' : '000000');
  /** Moves earlier requests out of the resend cooldown. */
  const skipCooldown = () =>
    ctx.prisma.otpChallenge.updateMany({
      data: { createdAt: new Date(Date.now() - 60_000) },
    });

  async function staff(
    role: 'ADMIN' | 'OFFICER' | 'SUPERVISOR',
    email: string,
    extra = {},
  ) {
    await ctx.prisma.department.upsert({
      where: { id: 'T1' },
      create: {
        id: 'T1',
        name: 'T1',
        serviceScope: 'x',
        jurisdictionType: 'x',
      },
      update: {},
    });
    return ctx.prisma.user.create({
      data: {
        email,
        role,
        departmentId: role === 'ADMIN' ? null : 'T1',
        passwordHash: await ctx.app.get(CryptoService).hashPassword(PASSWORD),
        ...extra,
      },
    });
  }
  async function login(email: string, password = PASSWORD) {
    const response = await http()
      .post(`${API}/auth/staff/login`)
      .send({ email, password })
      .expect(200);
    return response.headers['set-cookie'][0];
  }

  describe('citizen codes', () => {
    it('creates a citizen, sets a safe cookie and ends on logout', async () => {
      const challenge = await sendCode(newPhone());
      const response = await verify(challenge).expect(200);
      expect(response.body).toMatchObject({
        phone: challenge.phone,
        role: 'CITIZEN',
        email: null,
      });
      expect(response.body).not.toHaveProperty('passwordHash');
      const cookie = response.headers['set-cookie'][0];
      expect(cookie).toMatch(/HttpOnly/);
      expect(cookie).toMatch(/SameSite=Lax/);

      await http().get(`${API}/auth/me`).set('Cookie', cookie).expect(200);
      await http().post(`${API}/auth/logout`).set('Cookie', cookie).expect(204);
      await http().get(`${API}/auth/me`).set('Cookie', cookie).expect(401);
    });

    it('signs a returning citizen in to the same account', async () => {
      const phone = newPhone();
      const first = await verify(await sendCode(phone)).expect(200);
      await skipCooldown();
      const second = await verify(await sendCode(phone)).expect(200);
      expect((second.body as { id: string }).id).toBe(
        (first.body as { id: string }).id,
      );
    });

    it('accepts a code once, even for parallel requests', async () => {
      const challenge = await sendCode(newPhone());
      const responses = await Promise.all([
        verify(challenge),
        verify(challenge),
        verify(challenge),
      ]);
      expect(responses.map((r) => r.status).sort()).toEqual([200, 401, 401]);
    });

    it('locks the code after five wrong guesses', async () => {
      const challenge = await sendCode(newPhone());
      for (let guess = 0; guess < 5; guess++) {
        await verify({ ...challenge, code: wrong(challenge.code) }).expect(401);
      }
      await verify(challenge).expect(401);
    });

    it('rejects an expired code and a code for another phone', async () => {
      const challenge = await sendCode(newPhone());
      await verify({ ...challenge, phone: newPhone() }).expect(401);
      await ctx.prisma.otpChallenge.update({
        where: { id: challenge.challengeId },
        data: { expiresAt: new Date(Date.now() - 1) },
      });
      await verify(challenge).expect(401);
    });

    it('invalidates the old code on resend', async () => {
      const first = await sendCode(newPhone());
      await skipCooldown();
      const second = await sendCode(first.phone);
      await verify(first).expect(401);
      await verify(second).expect(200);
    });

    it('limits how often a phone receives codes', async () => {
      const phone = newPhone();
      const responses = await Promise.all(
        [1, 2, 3].map(() =>
          http().post(`${API}/auth/otp/request`).send({ phone }),
        ),
      );
      expect(responses.map((r) => r.status).sort()).toEqual([200, 429, 429]);
      expect(ctx.sms).toHaveLength(1);
    });

    it('refuses other countries and malformed numbers without sending', async () => {
      for (const phone of ['+15005550006', '12345', '']) {
        await http()
          .post(`${API}/auth/otp/request`)
          .send({ phone })
          .expect(400);
      }
      expect(ctx.sms).toHaveLength(0);
    });

    it('reports a failed SMS', async () => {
      ctx.failing.sms = true;
      await http()
        .post(`${API}/auth/otp/request`)
        .send({ phone: newPhone() })
        .expect(503);
    });

    it('never opens a staff or disabled account', async () => {
      const staffPhone = newPhone();
      await staff('OFFICER', 'phone@test.dev', { phone: staffPhone });
      await verify(await sendCode(staffPhone)).expect(401);

      const disabledPhone = newPhone();
      await ctx.prisma.user.create({
        data: { phone: disabledPhone, disabledAt: new Date() },
      });
      await verify(await sendCode(disabledPhone)).expect(401);
    });
  });

  describe('staff', () => {
    it('signs in and gives the same error for a wrong password or unknown email', async () => {
      await staff('OFFICER', 'officer@test.dev');
      await login('Officer@Test.dev');
      const attempt = (email: string) =>
        http()
          .post(`${API}/auth/staff/login`)
          .send({ email, password: 'nope' })
          .expect(401);
      const known = await attempt('officer@test.dev');
      const unknown = await attempt('nobody@test.dev');
      expect(known.body).toEqual(unknown.body);
    });

    it('resets a password once and ends existing sessions', async () => {
      await staff('OFFICER', 'reset@test.dev');
      const cookie = await login('reset@test.dev');
      for (const email of ['reset@test.dev', 'nobody@test.dev']) {
        await http()
          .post(`${API}/auth/password/forgot`)
          .send({ email })
          .expect(202);
      }
      await vi.waitFor(() => expect(ctx.emails).toHaveLength(1));
      const token = /#token=(\S+)/.exec(ctx.emails[0].button.url)![1];
      const body = { token, password: 'a brand new password' };
      await http().post(`${API}/auth/password/reset`).send(body).expect(204);
      await http().post(`${API}/auth/password/reset`).send(body).expect(400);
      await http().get(`${API}/auth/me`).set('Cookie', cookie).expect(401);
      await login('reset@test.dev', body.password);
    });

    it('lets only an admin manage staff, through an emailed invite', async () => {
      const boss = await staff('ADMIN', 'admin@test.dev');
      await staff('SUPERVISOR', 'supervisor@test.dev');
      const admin = await login('admin@test.dev');
      const supervisor = await login('supervisor@test.dev');
      const input = {
        email: 'new@test.dev',
        name: 'New',
        role: 'OFFICER',
        departmentId: 'T1',
      };
      const create = (cookie: string, body: object) =>
        http().post(`${API}/admin/users`).set('Cookie', cookie).send(body);

      await http().get(`${API}/admin/users`).expect(401);
      await create(supervisor, input).expect(403);
      await create(admin, { ...input, role: 'CITIZEN' }).expect(400);
      await create(admin, { ...input, departmentId: null }).expect(400);
      await create(admin, { ...input, departmentId: 'NOPE' }).expect(409);
      await create(admin, { ...input, role: 'SENIOR_OFFICER' }).expect(400);
      const created = await create(admin, input).expect(201);
      expect(created.body).toMatchObject({ inviteSent: true });
      await create(admin, input).expect(409);

      const token = /#token=(\S+)/.exec(ctx.emails[0].button.url)![1];
      await http()
        .post(`${API}/auth/password/reset`)
        .send({ token, password: PASSWORD })
        .expect(204);
      const officer = await login('new@test.dev');

      const { id } = (created.body as { user: { id: string } }).user;
      const patch = (target: string, body: object) =>
        http()
          .patch(`${API}/admin/users/${target}`)
          .set('Cookie', admin)
          .send(body);
      await patch(id, { disabled: true }).expect(200);
      await http().get(`${API}/auth/me`).set('Cookie', officer).expect(401);
      await patch(boss.id, { disabled: true }).expect(400);
      const find = async (search: string) => {
        const response = await http()
          .get(`${API}/admin/users`)
          .query({ search })
          .set('Cookie', admin)
          .expect(200);
        return (response.body as Page<User>).items.map(({ email }) => email);
      };
      expect(await find('NEW@')).toEqual(['new@test.dev']);
      expect(await find('nobody like this')).toEqual([]);
      const log = await http()
        .get(`${API}/admin/audit`)
        .set('Cookie', admin)
        .expect(200);
      expect((log.body as Page<AuditEntry>).items[0]).toMatchObject({
        entityId: id,
        person: 'New',
        reference: null,
      });
      expect(await ctx.prisma.auditLog.count({ where: { entityId: id } })).toBe(
        2,
      );
    });
  });

  it('blocks writes from another origin and throttles sign-in', async () => {
    const post = () =>
      http()
        .post(`${API}/auth/staff/login`)
        .send({ email: 'x@test.dev', password: 'x' });
    await post().set('Origin', 'https://evil.example').expect(403);
    const responses = await Promise.all(
      Array.from({ length: 25 }, () => post()),
    );
    expect(responses.filter((r) => r.status === 429).length).toBeGreaterThan(0);
    // Someone else behind the same web server is not affected.
    await post().set('X-Forwarded-For', '203.0.113.7').expect(401);
  });
});
