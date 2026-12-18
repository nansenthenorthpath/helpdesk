const host = process.env.TEST_DB_HOST ?? 'localhost:5432';

export const adminDatabaseUrl = `postgresql://helpdesk:helpdesk@${host}/postgres`;

export const testEnv = {
  NODE_ENV: 'test',
  PORT: '3999',
  DATABASE_URL: `postgresql://helpdesk:helpdesk@${host}/helpdesk_test`,
  REDIS_HOST: 'localhost',
  REDIS_PORT: '6379',
  JWT_SECRET: 'test-secret-test-secret-test-secret-123',
  JWT_EXPIRES_IN: '1h',
  MAIL_TRANSPORT: 'memory',
  MAIL_FROM: 'support@helpdesk.local',
  INBOUND_WEBHOOK_SECRET: 'test-inbound-secret',
  SLA_WARNING_PERCENT: '80',
};
