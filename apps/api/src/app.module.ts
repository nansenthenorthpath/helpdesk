import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { configSections, validateEnv } from './config/index.js';
import { DatabaseModule } from './infra/database/index.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: ['.env'],
      load: configSections,
      validate: validateEnv,
    }),
    DatabaseModule,
  ],
})
export class AppModule {}
