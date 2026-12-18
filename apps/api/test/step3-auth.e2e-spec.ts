import type { INestApplication } from '@nestjs/common';
import { createApp, http, loginAs } from './helpers/app.js';
import { PASSWORD, createUser, db, resetDb } from './helpers/db.js';

describe('Step 3: authentication', () => {
  let app: INestApplication;

  beforeAll(async () => {
    await resetDb();
    await createUser('agent@helpdesk.local', 'AGENT');
    app = await createApp();
  });
  afterAll(async () => {
    await app?.close();
    await db.$disconnect();
  });

  it('logs in and never returns the password hash', async () => {
    const res = await http(app).post('/v1/auth/login').send({ email: 'agent@helpdesk.local', password: PASSWORD }).expect(200);
    expect(res.body).toMatchObject({ accessToken: expect.any(String), user: { role: 'AGENT' } });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('answers the same way for a wrong password and an unknown email', async () => {
    const wrong = await http(app).post('/v1/auth/login').send({ email: 'agent@helpdesk.local', password: 'wrong-pass' }).expect(401);
    const unknown = await http(app).post('/v1/auth/login').send({ email: 'ghost@helpdesk.local', password: PASSWORD }).expect(401);
    expect(wrong.body.code).toBe('INVALID_CREDENTIALS');
    expect(unknown.body.code).toBe('INVALID_CREDENTIALS');
  });

  it('protects routes by default', async () => {
    await http(app).get('/v1/auth/me').expect(401);
    await http(app).get('/v1/tickets').expect(401);
    await http(app).get('/v1/auth/me').set({ Authorization: 'Bearer garbage' }).expect(401);
  });

  it('returns the current user', async () => {
    const auth = await loginAs(app, 'agent@helpdesk.local');
    const res = await http(app).get('/v1/auth/me').set(auth).expect(200);
    expect(res.body).toMatchObject({ email: 'agent@helpdesk.local', role: 'AGENT' });
  });
});
