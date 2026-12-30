import { randomUUID } from 'node:crypto';
import type {
  CaseDetail,
  Conversation,
  CurrentConversation,
} from '@hackfusion/shared';
import request from 'supertest';
import { PolicyImportService } from '../src/modules/policy/services/policy-import.service.js';
import { createTestApp } from './create-app.js';
import { v1 } from './policy-fixtures.js';
import { resetDatabase } from './reset-database.js';
import { signedIn } from './staff-session.js';

const API = '/api/v1';

describe('One chat per problem (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let citizen: string;
  const http = () => request(ctx.app.getHttpServer());

  /** Returns the new guest cookie too, when there is one. */
  const start = async (cookie: string, id?: string) => {
    const response = await http()
      .post(`${API}/conversations`)
      .set('Cookie', cookie)
      .send({ language: 'EN', id })
      .expect(201);
    const [set] = response.headers['set-cookie'] ?? [];
    return {
      id: (response.body as Conversation).id,
      cookie: set ? set.split(';')[0] : cookie,
    };
  };
  const draft = async (cookie: string, conversationId: string) => {
    const response = await http()
      .post(`${API}/grievances`)
      .set('Cookie', cookie)
      .send({
        clientSubmissionId: randomUUID(),
        conversationId,
        description: 'No water since Monday.',
      })
      .expect(201);
    return response.body as CaseDetail;
  };
  const open = async (cookie: string, query: object = {}) => {
    const response = await http()
      .get(`${API}/conversations/current`)
      .query(query)
      .set('Cookie', cookie)
      .expect(200);
    return response.body as CurrentConversation;
  };
  const discard = (cookie: string, id: string) =>
    http()
      .post(`${API}/grievances/${id}/cancel`)
      .set('Cookie', cookie)
      .expect((response) => expect(response.status).toBeLessThan(300));

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    await ctx.app.get(PolicyImportService).import('V1', v1, null);
    citizen = (await signedIn(ctx.app, 'CITIZEN')).cookie;
  });
  afterAll(() => ctx.app.close());

  it('starts a new chat beside an unsent complaint and keeps both', async () => {
    const water = await start(citizen, randomUUID());
    const unsent = await draft(citizen, water.id);
    const chosen = randomUUID();
    expect(await open(citizen, { id: chosen })).toMatchObject({
      conversation: null,
      finished: false,
    });
    expect((await start(citizen, chosen)).id).toBe(chosen);
    // A retry returns the same chat.
    expect((await start(citizen, chosen)).id).toBe(chosen);
    expect(await open(citizen, { id: chosen })).toMatchObject({
      conversation: { id: chosen },
      draft: null,
    });
    // The complaint leads back to its own chat.
    expect(await open(citizen, { caseId: unsent.id })).toMatchObject({
      conversation: { id: water.id },
      draft: { id: unsent.id },
    });
  });

  it('says when the complaint of a chat is finished', async () => {
    const { id } = await start(citizen, randomUUID());
    await discard(citizen, (await draft(citizen, id)).id);
    expect(await open(citizen, { id })).toMatchObject({ finished: true });
  });

  it('never opens the chat of someone else', async () => {
    const { id } = await start(citizen, randomUUID());
    const unsent = await draft(citizen, id);
    const stranger = (await signedIn(ctx.app, 'CITIZEN')).cookie;
    for (const cookie of [stranger, '']) {
      for (const query of [{ id }, { caseId: unsent.id }]) {
        expect((await open(cookie, query)).conversation).toBeNull();
      }
      expect((await start(cookie, id)).id).not.toBe(id);
    }
  });

  it('gives a guest a new chat only when no complaint would be lost', async () => {
    const first = await start('', randomUUID());
    // Nothing is written down yet, so it can go.
    const second = await start(first.cookie, randomUUID());
    expect(second.id).not.toBe(first.id);
    const unsent = await draft(second.cookie, second.id);
    expect((await start(second.cookie, randomUUID())).id).toBe(second.id);
    await discard(second.cookie, unsent.id);
    const chosen = randomUUID();
    const third = await start(second.cookie, chosen);
    expect(third.id).toBe(chosen);
    expect((await open(third.cookie)).conversation?.id).toBe(chosen);
  });
});
