import { registerAs, type ConfigType } from '@nestjs/config';
import type { MailTransport } from './env.validation.js';

export const appConfig = registerAs('app', () => ({
  env: process.env.NODE_ENV!,
  port: Number(process.env.PORT),
}));

export const databaseConfig = registerAs('database', () => ({
  url: process.env.DATABASE_URL!,
}));

export const redisConfig = registerAs('redis', () => ({
  host: process.env.REDIS_HOST!,
  port: Number(process.env.REDIS_PORT),
}));

export const jwtConfig = registerAs('jwt', () => ({
  secret: process.env.JWT_SECRET!,
  expiresIn: process.env.JWT_EXPIRES_IN!,
}));

export const mailConfig = registerAs('mail', () => ({
  transport: process.env.MAIL_TRANSPORT as MailTransport,
  smtp: {
    host: process.env.SMTP_HOST!,
    port: Number(process.env.SMTP_PORT),
  },
  from: process.env.MAIL_FROM!,
  inboundWebhookSecret: process.env.INBOUND_WEBHOOK_SECRET!,
}));

export const slaConfig = registerAs('sla', () => ({
  warningPercent: Number(process.env.SLA_WARNING_PERCENT),
}));

export const configSections = [
  appConfig,
  databaseConfig,
  redisConfig,
  jwtConfig,
  mailConfig,
  slaConfig,
];

export type AppConfig = ConfigType<typeof appConfig>;
export type DatabaseConfig = ConfigType<typeof databaseConfig>;
export type RedisConfig = ConfigType<typeof redisConfig>;
export type JwtConfig = ConfigType<typeof jwtConfig>;
export type MailConfig = ConfigType<typeof mailConfig>;
export type SlaConfig = ConfigType<typeof slaConfig>;
