import { INestApplication, ValidationPipe } from '@nestjs/common';

/** Settings shared by `main.ts` and the e2e tests. */
export function setupApp(app: INestApplication) {
  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableShutdownHooks();
}
