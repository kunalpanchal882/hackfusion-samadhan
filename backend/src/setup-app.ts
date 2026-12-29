import {
  INestApplication,
  RequestMethod,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { ENV } from './config/config.module.js';
import type { Env } from './config/env.js';

/** Settings shared by `main.ts` and the e2e tests. */
export function setupApp(app: INestApplication) {
  const env = app.get<Env>(ENV);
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
