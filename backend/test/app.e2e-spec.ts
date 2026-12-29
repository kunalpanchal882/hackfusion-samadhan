import request from 'supertest';
import { createTestApp } from './create-app.js';

describe('App (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(() => ctx.app.close());

  it('/health is public and outside the API prefix', () =>
    request(ctx.app.getHttpServer()).get('/health').expect(200));

  it('the old open user routes are gone', async () => {
    await request(ctx.app.getHttpServer()).get('/users').expect(404);
    await request(ctx.app.getHttpServer()).get('/api/v1/users').expect(404);
  });

  it('allows credentialed requests from the frontend only', async () => {
    const response = await request(ctx.app.getHttpServer())
      .get('/health')
      .set('Origin', 'http://localhost:3000');
    expect(response.headers['access-control-allow-origin']).toBe(
      'http://localhost:3000',
    );
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });
});
