import type { INestApplication } from '@nestjs/common';
import { createApp, http } from './helpers/app.js';
import { createGroup, db, resetDb } from './helpers/db.js';

describe('Step 2: request pipeline', () => {
  let app: INestApplication;

  beforeAll(async () => {
    await resetDb();
    await createGroup('General', true);
    app = await createApp();
  });
  afterAll(async () => {
    await app?.close();
    await db.$disconnect();
  });

  it('returns a generated X-Request-Id and reuses an incoming one', async () => {
    const generated = await http(app).get('/nope');
    expect(generated.headers['x-request-id']).toEqual(expect.any(String));
    const reused = await http(app).get('/nope').set('X-Request-Id', 'abc-123');
    expect(reused.headers['x-request-id']).toBe('abc-123');
  });

  it('uses the unified error format', async () => {
    const res = await http(app).get('/nope').set('X-Request-Id', 'req-1').expect(404);
    expect(res.body).toMatchObject({ code: 'NOT_FOUND', message: expect.any(String), requestId: 'req-1' });
  });

  it('rejects invalid and unknown fields with details', async () => {
    const res = await http(app).post('/v1/tickets').send({ email: 'nope', admin: true }).expect(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
    expect(res.body.details.map((d: { field: string }) => d.field)).toEqual(expect.arrayContaining(['email', 'admin']));
  });

  it('exposes health checks without a version', async () => {
    await http(app).get('/health/live').expect(200);
    await http(app).get('/health/ready').expect(200);
  });
});
