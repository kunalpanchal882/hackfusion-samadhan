import type { NestExpressApplication } from '@nestjs/platform-express';
import { RequestMethod, StandardSchemaValidationPipe } from '@nestjs/common';
import { json } from 'express';
import { ENV } from './config/config.module.js';
import type { Env } from './config/env.js';

/** Settings shared by `main.ts` and the e2e tests. */
export function setupApp(app: NestExpressApplication) {
  const env = app.get<Env>(ENV);
  // Browsers reach the API through the Next.js server. Rate limits need the visitor's address,
  // and only a proxy on this machine or private network may state it.
  app.set('trust proxy', 'loopback, uniquelocal');
  // Vapi repeats the whole call so far in every request.
  app.use('/api/v1/webhooks/vapi', json({ limit: '2mb' }));
  // Nest leaves out its own parser once it finds one, so the other routes need it here.
  app.useBodyParser('json');
  app.enableCors({
    origin: new URL(env.FRONTEND_URL).origin,
    credentials: true,
  });
  app.setGlobalPrefix('api/v1', {
    exclude: [{ path: 'health', method: RequestMethod.GET }],
  });
  // Validates only parameters that declare a schema, such as `@Body({ schema })`.
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.enableShutdownHooks();
}
