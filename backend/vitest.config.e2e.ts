import { defineConfig } from 'vitest/config';
import { TEST_WORKERS } from './test/workers.js';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    globalSetup: './test/global-setup.ts',
    setupFiles: './test/worker-setup.ts',
    maxWorkers: TEST_WORKERS,
  },
});
