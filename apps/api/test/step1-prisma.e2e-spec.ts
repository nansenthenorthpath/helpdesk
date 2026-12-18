import type { INestApplication, Type } from '@nestjs/common';
import { createApp } from './helpers/app.js';

describe('Step 1: PrismaService', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp();
  });
  afterAll(() => app?.close());

  it('is provided by the application and can query the database', async () => {
    const path = '../src/infra/database/prisma.service.js';
    const { PrismaService } = (await import(/* @vite-ignore */ path)) as { PrismaService: Type };
    const prisma = app.get(PrismaService, { strict: false });
    await expect(prisma.user.count()).resolves.toEqual(expect.any(Number));
  });
});
