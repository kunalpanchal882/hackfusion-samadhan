import type { AddressInfo } from 'node:net';
import type { ChannelPreference, InboxItem } from '@hackfusion/shared';
import request from 'supertest';
import { notify } from '../src/modules/case-core/case-events.js';
import { NotificationWorkerService } from '../src/modules/notifications/services/notification-worker.service.js';
import { PolicyImportService } from '../src/modules/policy/services/policy-import.service.js';
import { createTestApp } from './create-app.js';
import { v1 } from './policy-fixtures.js';
import { resetDatabase } from './reset-database.js';
import { signedIn } from './staff-session.js';
import { submitCase } from './submitted-case.js';

const API = '/api/v1';
type Person = Awaited<ReturnType<typeof signedIn>>;

describe('Notifications (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let citizen: Person;
  let phone = 9_200_000_000;
  const http = () => request(ctx.app.getHttpServer());
  const work = () => ctx.app.get(NotificationWorkerService).run();

  const inbox = async (who: Person, filter = 'all') => {
    const response = await http()
      .get(`${API}/notifications`)
      .query({ filter })
      .set('Cookie', who.cookie)
      .expect(200);
    return (response.body as { items: InboxItem[] }).items;
  };
  const choose = (who: Person, channel: string, enabled = true) =>
    http()
      .put(`${API}/notification-preferences`)
      .set('Cookie', who.cookie)
      .send({ channel, enabled });
  const newCitizen = async (language: 'EN' | 'HI' | 'MR' = 'EN') => {
    const person = await signedIn(ctx.app, 'CITIZEN');
    const number = `+91${phone++}`;
    await ctx.prisma.user.update({
      where: { id: person.user.id },
      data: { phone: number, phoneVerifiedAt: new Date(), language },
    });
    return { ...person, phone: number };
  };
  const caseFor = (
    who: Person,
    categoryId = 'C001',
    answers: Record<string, string> = {},
  ) =>
    submitCase(ctx.app, {
      citizenId: who.user.id,
      categoryId,
      taluka: 'Nanded',
      submittedAt: new Date('2026-12-28T06:00:00Z'),
      answers,
    });
  const tell = (who: Person, grievanceId: string, key = grievanceId) =>
    ctx.prisma.$transaction((tx) =>
      notify(tx, [who.user.id], { topic: 'case.registered', key, grievanceId }),
    );
  const clearSent = () => {
    ctx.sms.length = ctx.emails.length = ctx.whatsapps.length = 0;
  };

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    await ctx.app.get(PolicyImportService).import('V1', v1, null);
  });
  beforeEach(async () => {
    citizen = await newCitizen();
    ctx.failing.sms = false;
    await work();
    clearSent();
  });
  afterAll(() => ctx.app.close());

  describe('inbox', () => {
    it('shows readable text once per event and tracks what was read', async () => {
      const item = await caseFor(citizen);
      await tell(citizen, item.id);
      await tell(citizen, item.id);
      const [entry, ...rest] = await inbox(citizen, 'unread');
      expect(rest).toEqual([]);
      expect(entry).toMatchObject({
        title: 'Complaint registered',
        body: `Complaint ${item.reference} is registered with Public Works Department. Target date: 2 Jan 2027.`,
        readAt: null,
      });
      const stranger = await newCitizen();
      const read = (who: Person) =>
        http()
          .post(`${API}/notifications/${entry.id}/read`)
          .set('Cookie', who.cookie);
      await read(stranger).expect(404);
      await read(citizen).expect(204);
      expect(await inbox(citizen, 'unread')).toEqual([]);
      expect(await inbox(citizen)).toHaveLength(1);
    });

    it('uses the reader’s language', async () => {
      const reader = await newCitizen('MR');
      await tell(reader, (await caseFor(reader)).id);
      expect((await inbox(reader))[0].title).toBe('तक्रार नोंदवली');
    });
  });

  describe('live stream', () => {
    it('announces committed changes only to the right person', async () => {
      await ctx.app.listen(0);
      const { port } = ctx.app.getHttpServer().address() as AddressInfo;
      const url = `http://127.0.0.1:${port}${API}/notifications/stream`;
      expect((await fetch(url)).status).toBe(401);

      const abort = new AbortController();
      const response = await fetch(url, {
        headers: { Cookie: citizen.cookie },
        signal: abort.signal,
      });
      expect(response.headers.get('content-type')).toContain(
        'text/event-stream',
      );
      const counts: number[] = [];
      const reading = (async () => {
        const decoder = new TextDecoder();
        for await (const chunk of response.body!) {
          for (const [, unread] of decoder
            .decode(chunk as Uint8Array)
            .matchAll(/"unread":(\d+)/g)) {
            counts.push(Number(unread));
          }
        }
      })().catch(() => undefined);
      await vi.waitFor(() => expect(counts).toEqual([0]));

      const item = await caseFor(citizen);
      await tell(await newCitizen(), item.id);
      await ctx.prisma
        .$transaction(async (tx) => {
          await notify(tx, [citizen.user.id], {
            topic: 'case.progress',
            key: 'rolled-back',
          });
          throw new Error('undo');
        })
        .catch(() => undefined);
      await tell(citizen, item.id);
      await vi.waitFor(() => expect(counts).toEqual([0, 1]));
      await http()
        .post(`${API}/notifications/read-all`)
        .set('Cookie', citizen.cookie)
        .expect(204);
      await vi.waitFor(() => expect(counts).toEqual([0, 1, 0]));
      abort.abort();
      await reading;
    });
  });

  it('ends open streams when the server stops', async () => {
    const other = await createTestApp();
    const viewer = await signedIn(other.app, 'CITIZEN');
    await other.app.listen(0);
    const { port } = other.app.getHttpServer().address() as AddressInfo;
    const response = await fetch(
      `http://127.0.0.1:${port}${API}/notifications/stream`,
      { headers: { Cookie: viewer.cookie } },
    );
    const decoder = new TextDecoder();
    let received = '';
    const ended = (async () => {
      for await (const chunk of response.body!) {
        received += decoder.decode(chunk as Uint8Array);
      }
    })();
    await vi.waitFor(() => expect(received).toContain('event: inbox'));
    await other.app.close();
    // Resolves only if the server closed the stream properly.
    await ended;
  });

  describe('citizen channels', () => {
    it('sends nothing outside the app until the citizen chooses', async () => {
      await tell(citizen, (await caseFor(citizen)).id);
      await work();
      expect([ctx.sms, ctx.emails, ctx.whatsapps]).toEqual([[], [], []]);
    });

    it('sends to every chosen channel once, and stops when turned off', async () => {
      const person = await newCitizen('HI');
      await choose(person, 'SMS').expect(200);
      const chosen = await choose(person, 'WHATSAPP').expect(200);
      expect(chosen.body as ChannelPreference[]).toEqual([
        {
          channel: 'WHATSAPP',
          enabled: true,
          available: true,
          destination: `••••${person.phone.slice(-4)}`,
        },
        {
          channel: 'SMS',
          enabled: true,
          available: true,
          destination: `••••${person.phone.slice(-4)}`,
        },
        {
          channel: 'EMAIL',
          enabled: false,
          available: true,
          destination: null,
        },
      ]);
      const item = await caseFor(person);
      await tell(person, item.id);
      await Promise.all([work(), work()]);
      await work();
      expect(ctx.sms).toHaveLength(1);
      expect(ctx.sms[0]).toMatchObject({ to: person.phone });
      expect(ctx.sms[0].body).toMatch(new RegExp(`^समाधान: शिकायत ${item.reference}`));
      expect(ctx.whatsapps).toHaveLength(1);
      const { body } = ctx.whatsapps[0];
      expect(body).toMatch(/^✅ \*शिकायत दर्ज हुई\*/);
      expect(body).toContain('📌 स्थिति: विभाग के पास');
      expect(body).toContain('आपको कुछ नहीं करना है');
      // Not repeated below the text that already says it.
      expect(body.split(item.reference!)).toHaveLength(2);

      await choose(person, 'SMS', false).expect(200);
      await tell(person, item.id, 'second');
      await work();
      expect(ctx.sms).toHaveLength(1);
      expect(ctx.whatsapps).toHaveLength(2);
    });

    it('keeps minor updates off paid channels', async () => {
      const person = await newCitizen('EN');
      await choose(person, 'SMS').expect(200);
      await choose(person, 'WHATSAPP').expect(200);
      const { id } = await caseFor(person);
      await ctx.prisma.$transaction((tx) =>
        notify(tx, [person.user.id], {
          topic: 'case.started',
          key: id,
          grievanceId: id,
          variables: { department: 'Roads' },
        }),
      );
      await work();
      expect(await inbox(person)).toHaveLength(1);
      expect(ctx.whatsapps).toHaveLength(1);
      expect(ctx.sms).toEqual([]);
    });

    it('suppresses a queued message when consent is withdrawn first', async () => {
      await choose(citizen, 'SMS').expect(200);
      ctx.failing.sms = true;
      await tell(citizen, (await caseFor(citizen)).id);
      await work();
      ctx.failing.sms = false;
      await choose(citizen, 'SMS', false).expect(200);
      await ctx.prisma.notificationDelivery.updateMany({
        where: { status: 'QUEUED' },
        data: { nextAttemptAt: new Date(0) },
      });
      await work();
      expect(ctx.sms).toEqual([]);
      expect(
        await ctx.prisma.notificationDelivery.findFirst({
          where: { notification: { recipientId: citizen.user.id } },
        }),
      ).toMatchObject({ status: 'SUPPRESSED' });
    });

    it('needs a confirmed email address', async () => {
      await choose(citizen, 'EMAIL').expect(409);
      const email = `c${citizen.user.id}@mail.dev`;
      await http()
        .post(`${API}/me/email`)
        .set('Cookie', citizen.cookie)
        .send({ email })
        .expect(202);
      await choose(citizen, 'EMAIL').expect(409);
      const link = new URL(ctx.emails[0].button.url);
      const values = Object.fromEntries(
        new URLSearchParams(link.hash.slice(1)),
      );
      const confirm = (body: object) =>
        http().post(`${API}/me/email/confirm`).send(body);
      await confirm({ ...values, email: 'other@mail.dev' }).expect(400);
      await confirm(values).expect(204);
      await confirm(values).expect(400);
      await choose(citizen, 'EMAIL').expect(200);
      clearSent();
      await tell(citizen, (await caseFor(citizen)).id);
      await work();
      expect(ctx.emails).toMatchObject([
        { to: email, subject: 'Complaint registered' },
      ]);
    });

    it('follows the reply channel chosen for one complaint', async () => {
      await choose(citizen, 'WHATSAPP').expect(200);
      await tell(
        citizen,
        (await caseFor(citizen, 'C001', { channel: 'sms' })).id,
      );
      await tell(
        citizen,
        (await caseFor(citizen, 'C001', { channel: 'portal' })).id,
      );
      await work();
      expect(ctx.sms).toHaveLength(1);
      expect(ctx.whatsapps).toEqual([]);
    });

    it('reveals nothing about a protected case', async () => {
      await choose(citizen, 'SMS').expect(200);
      const item = await caseFor(citizen, 'C017');
      await tell(citizen, item.id);
      await work();
      expect(ctx.sms[0].body).toBe(
        'Samadhan: You have a private update. Sign in to read it.',
      );
      const stored = await ctx.prisma.notificationDelivery.findFirstOrThrow({
        where: { notification: { recipientId: citizen.user.id } },
      });
      expect(stored.destinationEncrypted).not.toContain(
        (citizen as Person & { phone: string }).phone.slice(-6),
      );
    });
  });

  describe('delivery', () => {
    it('emails staff about new work, and only for topics that need it', async () => {
      const officer = await signedIn(ctx.app, 'OFFICER', 'D001');
      const email = `o${officer.user.id}@staff.dev`;
      await ctx.prisma.user.update({
        where: { id: officer.user.id },
        data: { email, emailVerifiedAt: new Date() },
      });
      const { id } = await caseFor(citizen);
      await ctx.prisma.$transaction((tx) =>
        notify(tx, [officer.user.id], {
          topic: 'details.received',
          key: id,
          grievanceId: id,
        }),
      );
      await work();
      expect(await inbox(officer)).toHaveLength(2);
      expect(ctx.emails).toMatchObject([{ to: email, subject: 'New task' }]);
      await http()
        .get(`${API}/notification-preferences`)
        .set('Cookie', officer.cookie)
        .expect(403);
    });

    it('does not count a sent message as failed, and stops after repeated interruptions', async () => {
      const admin = await signedIn(ctx.app, 'ADMIN');
      await choose(citizen, 'SMS').expect(200);
      await tell(citizen, (await caseFor(citizen)).id);
      await work();
      expect(ctx.sms).toHaveLength(1);
      const { id } = await ctx.prisma.notificationDelivery.findFirstOrThrow({
        where: { notification: { recipientId: citizen.user.id } },
      });
      // As if the process stopped after sending and before saving, again and again.
      for (let crash = 0; crash < 8; crash++) {
        await ctx.prisma.notificationDelivery.updateMany({
          where: { id, status: { not: 'FAILED' } },
          data: { status: 'PROCESSING', leaseUntil: new Date(0) },
        });
        await work();
      }
      expect(ctx.sms).toHaveLength(5);
      expect(await inbox(admin)).toMatchObject([{ topic: 'delivery.failed' }]);
      await ctx.prisma.notification.deleteMany({
        where: { topic: 'delivery.failed' },
      });
    });

    it('retries a failure, then tells an admin, who can send it again', async () => {
      const admin = await signedIn(ctx.app, 'ADMIN');
      await choose(citizen, 'SMS').expect(200);
      await tell(citizen, (await caseFor(citizen)).id);
      ctx.failing.sms = true;
      for (let attempt = 0; attempt < 6; attempt++) {
        await work();
        await ctx.prisma.notificationDelivery.updateMany({
          where: { status: 'QUEUED' },
          data: { nextAttemptAt: new Date(0) },
        });
      }
      const list = await http()
        .get(`${API}/admin/deliveries`)
        .set('Cookie', admin.cookie)
        .expect(200);
      const [failed] = (list.body as { items: { id: string }[] }).items;
      expect(failed).toMatchObject({
        channel: 'SMS',
        status: 'FAILED',
        retryCount: 5,
      });
      expect(JSON.stringify(list.body)).not.toContain('+91');
      expect((await inbox(admin)).map((entry) => entry.topic)).toEqual([
        'delivery.failed',
      ]);

      ctx.failing.sms = false;
      const retry = () =>
        http()
          .post(`${API}/admin/deliveries/${failed.id}/retry`)
          .set('Cookie', admin.cookie);
      await retry().expect(204);
      await work();
      await work();
      expect(ctx.sms).toHaveLength(1);
      await retry().expect(404);
    });
  });
});
