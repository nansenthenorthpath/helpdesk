import type { INestApplication } from '@nestjs/common';
import { createApp, http } from './helpers/app.js';

describe('Application', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp();
  });
  afterAll(() => app?.close());

  it('boots with a valid environment and answers 404 for unknown routes', async () => {
    await http(app).get('/definitely-not-a-route').expect(404);
  });
});
