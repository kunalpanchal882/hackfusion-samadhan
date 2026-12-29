import { TEST_DATABASE } from './workers.js';

// Runs in each worker before its test file.
const url = new URL(process.env.DATABASE_URL!);
url.pathname = `/${TEST_DATABASE}_${process.env.VITEST_POOL_ID}`;
process.env.DATABASE_URL = url.href;
