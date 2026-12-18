import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { PASSWORD } from './db.js';

export async function createApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  if (existsSync(fileURLToPath(new URL('../../src/app/setup.ts', import.meta.url)))) {
    const setupPath = '../../src/app/setup.js';
    const { configureApp } = await import(/* @vite-ignore */ setupPath);
    configureApp(app);
  }
  await app.init();
  return app;
}

export const http = (app: INestApplication) => request(app.getHttpServer());

export async function loginAs(app: INestApplication, email: string): Promise<{ Authorization: string }> {
  const res = await http(app).post('/v1/auth/login').send({ email, password: PASSWORD }).expect(200);
  return { Authorization: `Bearer ${res.body.accessToken}` };
}
