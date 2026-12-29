import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { ENV } from './config/config.module.js';
import { type Env, parseEnv } from './config/env.js';
import { startTracing } from './integrations/tracing/tracing.js';
import { setupApp } from './setup-app.js';

async function bootstrap() {
  // First, so the model library finds the tracer when it loads.
  startTracing(parseEnv(process.env));
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  setupApp(app);
  await app.listen(app.get<Env>(ENV).PORT);
}
await bootstrap();
