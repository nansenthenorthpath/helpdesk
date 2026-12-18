import { execSync } from 'node:child_process';
import pg from 'pg';
import { adminDatabaseUrl, testEnv } from './env.js';

export default async function setup() {
  const client = new pg.Client({ connectionString: adminDatabaseUrl });
  await client.connect().catch((error: Error) => {
    throw new Error(`Postgres is not reachable. Run "pnpm db:up" first. (${error.message})`);
  });
  await client.query('DROP DATABASE IF EXISTS helpdesk_test WITH (FORCE)');
  await client.query('CREATE DATABASE helpdesk_test');
  await client.end();
  execSync('npx prisma migrate deploy', { stdio: 'pipe', env: { ...process.env, ...testEnv } });
}
