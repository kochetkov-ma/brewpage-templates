import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: 'templates',
    workers: 2,
    fullyParallel: true,
    use: {
        actionTimeout: 5000,
        screenshot: 'only-on-failure',
    },
});
