import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: 'templates',
    testMatch: '**/scenario.spec.js',
    reporter: 'list',
    workers: 2,
    fullyParallel: true,
    use: {
        actionTimeout: 5000,
        screenshot: 'only-on-failure',
    },
});
