import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [svelte()],
  assetsInclude: ['**/*.glb'],
  server: {
    port: 5173,
    open: false,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // 15F sim/bookmark contracts can exceed Vitest's 5s default on smaller CI/cloud CPUs.
    testTimeout: 30_000,
  },
});
