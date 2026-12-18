import { defineConfig } from 'vitest/config';
import { testEnv } from './test/helpers/env.js';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    globalSetup: ['./test/helpers/global-setup.ts'],
    env: testEnv,
    fileParallelism: false,
    hookTimeout: 30_000,
  },
});
