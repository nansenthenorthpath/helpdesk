import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';
import { appConfig } from '../../config/app.config.js';
import { validateEnv } from '../../config/env.validation.js';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      load: [appConfig],
    }),
    DbModule,
  ],
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DbModule {}
