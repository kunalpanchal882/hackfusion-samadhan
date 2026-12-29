import { randomUUID } from 'node:crypto';
import type { McpToken } from '@hackfusion/shared';
import { connectMcpClient } from '@nestjs/mcp/testing';
import request from 'supertest';
import { PolicyImportService } from '../src/modules/policy/services/policy-import.service.js';
import { createTestApp } from './create-app.js';
import { v1 } from './policy-fixtures.js';
import { resetDatabase } from './reset-database.js';
import { signedIn } from './staff-session.js';
import { submitCase } from './submitted-case.js';

const API = '/api/v1';
type Person = Awaited<ReturnType<typeof signedIn>>;

describe('MCP server (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  let citizen: Person, officer: Person;
  const http = () => request(ctx.app.getHttpServer());

  const tokenFor = async (who: Person) => {
    const response = await http()
      .post(`${API}/mcp-tokens`)
      .set('Cookie', who.cookie)
      .expect(201);
    return (response.body as McpToken).token;
  };
  const connect = async (who: Person) =>
    connectMcpClient(ctx.app, { token: await tokenFor(who) });
  type Client = Awaited<ReturnType<typeof connect>>;
  const call = async (client: Client, name: string, args: object = {}) => {
    const result = await client.callTool({ name, arguments: { ...args } });
    return { failed: result.isError === true, text: JSON.stringify(result) };
  };
  const initialize = (token?: string) => {
    const pending = http()
      .post(`${API}/mcp`)
      .set('Accept', 'application/json, text/event-stream');
    if (token) pending.set('Authorization', `Bearer ${token}`);
    return pending.send({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'test', version: '1' },
      },
    });
  };

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    await ctx.app.get(PolicyImportService).import('V1', v1, null);
    citizen = await signedIn(ctx.app, 'CITIZEN');
    officer = await signedIn(ctx.app, 'OFFICER', 'D001');
  });
  afterAll(() => ctx.app.close());

  it('works over HTTP only with a valid token, and never with the cookie', async () => {
    const token = await tokenFor(citizen);
    await initialize(token).expect(200);
    await initialize().expect(401);
    await initialize(`${token.slice(0, -1)}x`).expect(401);
    const [session, , signature] = token.split('.');
    await initialize(`${session}.9999999999.${signature}`).expect(401);
    await initialize().set('Cookie', citizen.cookie).expect(401);
  });

  it('ends with the session, and gives admins no access', async () => {
    const leaving = await signedIn(ctx.app, 'CITIZEN');
    const token = await tokenFor(leaving);
    await http()
      .post(`${API}/auth/logout`)
      .set('Cookie', leaving.cookie)
      .expect(204);
    await initialize(token).expect(401);
    const admin = await signedIn(ctx.app, 'ADMIN');
    await http()
      .post(`${API}/mcp-tokens`)
      .set('Cookie', admin.cookie)
      .expect(403);
  });

  it('lets an agent prepare a draft but offers no way to submit it', async () => {
    const client = await connect(citizen);
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).join()).not.toMatch(
      /submit|resolve|approve|admin/,
    );
    const input = {
      clientSubmissionId: randomUUID(),
      description: 'The street light has not worked for a week.',
      categoryId: 'C009',
      taluka: 'Nanded',
    };
    expect((await call(client, 'create_draft', input)).failed).toBe(false);
    await call(client, 'create_draft', input);
    const drafts = await ctx.prisma.grievance.findMany({
      where: { clientSubmissionId: input.clientSubmissionId },
    });
    expect(drafts).toMatchObject([{ status: 'DRAFT', reference: null }]);
    const invalid = await call(client, 'update_draft', {
      id: drafts[0].id,
      categoryId: 'C999',
    });
    expect(invalid.failed).toBe(true);
    await client.close();
  });

  it('shows each person only their own cases and tools', async () => {
    const other = await signedIn(ctx.app, 'CITIZEN');
    const { id } = await submitCase(ctx.app, {
      citizenId: other.user.id,
      categoryId: 'C001',
      taluka: 'Nanded',
      submittedAt: new Date(),
    });
    const mine = await connect(citizen);
    expect((await call(mine, 'get_complaint', { id })).failed).toBe(true);
    const staffOnly = await call(mine, 'get_case', { id }).catch(() => ({
      failed: true,
    }));
    expect(staffOnly.failed).toBe(true);
    await mine.close();

    const staff = await connect(officer);
    expect((await call(staff, 'list_tasks')).text).toContain(id);
    expect((await call(staff, 'get_case', { id })).failed).toBe(false);
    const posted = await call(staff, 'publish_update', {
      id,
      update: 'A team visits tomorrow.',
    });
    expect(posted.failed).toBe(false);
    await staff.close();
    const outsider = await connect(await signedIn(ctx.app, 'OFFICER', 'D010'));
    expect((await call(outsider, 'get_case', { id })).failed).toBe(true);
    await outsider.close();
  });
});
