import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { appConfig } from './config/app.config.js';
import { configureApp } from './app/setup.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {});
  const config = app.get(appConfig.KEY);
  configureApp(app);
  await app.listen(config.port);
}
await bootstrap();
