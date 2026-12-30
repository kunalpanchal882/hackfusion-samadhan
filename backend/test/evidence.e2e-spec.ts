import { randomUUID } from 'node:crypto';
import type { CaseDetail, CaseTasks, EvidenceReview } from '@hackfusion/shared';
import request from 'supertest';
import { AgentWorkerService } from '../src/modules/agent/services/agent-worker.service.js';
import { PolicyImportService } from '../src/modules/policy/services/policy-import.service.js';
import { createTestApp } from './create-app.js';
import { policyFiles, v1 } from './policy-fixtures.js';
import { resetDatabase } from './reset-database.js';
import { structuredModel } from './scripted-model.js';
import { signedIn } from './staff-session.js';
import { scene } from './synthetic-photo.js';

const API = '/api/v1';
type Person = Awaited<ReturnType<typeof signedIn>>;
const fixed = {
  samePlace: 'yes',
  problemBefore: 'yes',
  problemAfter: 'no',
  change: 'The hole in the road is filled.',
};
const filled = '<rect x="200" y="200" width="260" height="200" fill="#222"/>';

describe('Repair photos (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let citizen: Person, officer: Person, supervisor: Person;
  let seed = 100;
  const http = () => request(ctx.app.getHttpServer());
  const check = async () => {
    while (await ctx.app.get(AgentWorkerService).run());
  };

  const post = (who: Person, path: string, body: object = {}) =>
    http().post(`${API}${path}`).set('Cookie', who.cookie).send(body);
  /** Phones write local time. India is 5:30 ahead of UTC. */
  const localTime = (date: Date) =>
    new Date(date.getTime() + 5.5 * 3_600_000)
      .toISOString()
      .slice(0, 19)
      .replaceAll('-', ':')
      .replace('T', ' ');
  const picture = (id: number, extra = '', taken: Date | null = new Date()) => {
    const image = scene(id, extra);
    return (
      taken
        ? image.withExif({ IFD2: { DateTimeOriginal: localTime(taken) } })
        : image
    )
      .jpeg()
      .toBuffer();
  };
  const upload = (id: string, purpose: string, content: Buffer) =>
    http()
      .post(`${API}/grievances/${id}/attachments`)
      .set('Cookie', officer.cookie)
      .field('purpose', purpose)
      .attach('file', content, 'photo.jpg')
      .expect(201);
  const reviews = async (id: string, who = supervisor) => {
    const response = await http()
      .get(`${API}/grievances/${id}/evidence-reviews`)
      .set('Cookie', who.cookie)
      .expect(200);
    return response.body as EvidenceReview[];
  };
  const resolve = (id: string) =>
    post(officer, `/grievances/${id}/resolutions`, {
      description: 'The road surface was repaired.',
    });
  /** A submitted road case whose work is done, so only the photos are missing. */
  const workDone = async () => {
    const draft = await post(citizen, '/grievances', {
      clientSubmissionId: randomUUID(),
      description: 'A deep hole in the road near the bus stand.',
      categoryId: 'C001',
      taluka: 'Nanded',
      answers: { landmark: 'Bus stand', access_blocked: false, days_seen: 2 },
    }).expect(201);
    const { id, draftVersion } = draft.body as CaseDetail;
    await post(citizen, `/grievances/${id}/submit`, { draftVersion }).expect(
      200,
    );
    ctx.model.current = null;
    await check();
    const tasks = await http()
      .get(`${API}/grievances/${id}/tasks`)
      .set('Cookie', officer.cookie);
    const [task] = (tasks.body as CaseTasks).tasks;
    await post(officer, `/tasks/${task.id}/start`).expect(200);
    await post(officer, `/tasks/${task.id}/complete`, {
      note: 'Filled the hole',
    }).expect(200);
    return id;
  };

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
  });
  afterAll(() => ctx.app.close());

  it('lets a plausible repair through and explains what changed', async () => {
    const id = await workDone();
    const place = seed++;
    const model = structuredModel(fixed);
    ctx.model.current = model;
    await upload(id, 'BEFORE_RESOLUTION', await picture(place));
    await upload(id, 'AFTER_RESOLUTION', await picture(place, filled));
    await resolve(id).expect(409);
    await check();
    const [review] = await reviews(id);
    expect(review).toMatchObject({
      verdict: 'PLAUSIBLE',
      suspicious: [],
      change: 'The hole in the road is filled.',
    });
    expect(model.doGenerateCalls).toHaveLength(1);
    await resolve(id).expect(200);
  });

  it('sends a cropped photo from another case to a person, who rejects it', async () => {
    const first = await workDone();
    const stolen = seed++;
    ctx.model.current = null;
    await upload(first, 'BEFORE_RESOLUTION', await picture(seed++));
    await upload(first, 'AFTER_RESOLUTION', await picture(stolen));
    await check();

    const id = await workDone();
    ctx.model.current = structuredModel(fixed);
    await upload(id, 'BEFORE_RESOLUTION', await picture(seed++));
    const { default: sharp } = await import('sharp');
    const cropped = await sharp(await picture(stolen))
      .extract({ left: 30, top: 20, width: 560, height: 420 })
      .withExif({ IFD2: { DateTimeOriginal: localTime(new Date()) } })
      .jpeg({ quality: 70 })
      .toBuffer();
    await upload(id, 'AFTER_RESOLUTION', cropped);
    await check();
    const [review] = await reviews(id);
    // The model was convinced. The facts were not.
    expect(review).toMatchObject({
      verdict: 'SUSPICIOUS',
      suspicious: ['The after photo matches a photo from another case.'],
      decision: 'PENDING',
    });
    await resolve(id).expect(409);
    expect(
      await ctx.prisma.notification.count({
        where: {
          recipientId: supervisor.user.id,
          topic: 'evidence.review',
          grievanceId: id,
        },
      }),
    ).toBe(1);

    const decide = (who: Person, accept: boolean) =>
      post(who, `/evidence-reviews/${review.id}/decide`, {
        accept,
        note: 'Same photo as another street',
      });
    await decide(officer, true).expect(403);
    await decide(supervisor, false).expect(200);
    await decide(supervisor, true).expect(409);
    const refused = await resolve(id).expect(409);
    expect((refused.body as { message: string }).message).toMatch(/rejected/);
  });

  it('stops doubtful photos also where the policy does not ask for any', async () => {
    const id = await workDone();
    await ctx.prisma.grievance.update({
      where: { id },
      data: { evidenceMode: null },
    });
    ctx.model.current = null;
    const same = await picture(seed++);
    await upload(id, 'BEFORE_RESOLUTION', same);
    await upload(id, 'AFTER_RESOLUTION', Buffer.concat([same, Buffer.from('x')]));
    await resolve(id).expect(409);
    await check();
    const [review] = await reviews(id);
    expect(review.verdict).toBe('SUSPICIOUS');
    const refused = await resolve(id).expect(409);
    expect((refused.body as { message: string }).message).toMatch(/supervisor/);
    await post(supervisor, `/evidence-reviews/${review.id}/decide`, {
      accept: true,
      note: 'I visited the place',
    }).expect(200);
    await resolve(id).expect(200);
  });

  it('asks for more without blame when a photo has no time', async () => {
    const id = await workDone();
    const place = seed++;
    ctx.model.current = structuredModel(fixed);
    await upload(id, 'BEFORE_RESOLUTION', await picture(place));
    await upload(id, 'AFTER_RESOLUTION', await picture(place, filled, null));
    await check();
    const [review] = await reviews(id);
    expect(review.verdict).toBe('NEEDS_MORE_EVIDENCE');
    expect(review.suspicious).toEqual([]);
    await post(supervisor, `/evidence-reviews/${review.id}/decide`, {
      accept: true,
      note: 'I visited the place',
    }).expect(200);
    await resolve(id).expect(200);
  });

  it('spots an old photo, and a broken model still leads to a person', async () => {
    const id = await workDone();
    ctx.model.current = structuredModel(new Error('provider down'));
    await upload(id, 'BEFORE_RESOLUTION', await picture(seed++));
    await upload(
      id,
      'AFTER_RESOLUTION',
      await picture(seed++, '', new Date('2026-01-01T06:00:00Z')),
    );
    await check();
    expect((await reviews(id))[0]).toMatchObject({
      verdict: 'SUSPICIOUS',
      suspicious: ['The after photo was taken before this work could start.'],
    });
  });

  it('removes location data from what the model sees', async () => {
    const id = await workDone();
    const model = structuredModel(fixed);
    ctx.model.current = model;
    await upload(id, 'BEFORE_RESOLUTION', await picture(seed++));
    await upload(id, 'AFTER_RESOLUTION', await picture(seed++));
    await check();
    const { prompt } = model.doGenerateCalls[0];
    const files = prompt.flatMap((message) =>
      Array.isArray(message.content)
        ? message.content.filter((part) => part.type === 'file')
        : [],
    );
    expect(files).toHaveLength(2);
    expect(JSON.stringify(files)).not.toContain(
      Buffer.from('Exif').toString('base64').slice(0, 5),
    );
  });
});
