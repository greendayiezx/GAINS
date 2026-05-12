import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';
import { currentEnv } from './config/environments';

// Load .env file agar credentials tersedia via process.env
dotenv.config();


/**
 * Playwright Configuration for GAINS E2E Testing
 * - Uses Chromium with headed mode for manual reCAPTCHA bypass
 * - Extended timeouts for manual interactions
 *
 * Select environment via ENV variable:
 *   ENV=dev         → Development  (default)
 *   ENV=staging     → Staging
 *   ENV=production  → Production
 */
console.log(`\n🌐 Running tests against: [${currentEnv.name}] ${currentEnv.baseURL}\n`);

export default defineConfig({
    testDir: './tests',
    fullyParallel: false,
    forbidOnly: !!process.env.CI,
    retries: 0,
    workers: 1,
    reporter: [
        ['html', { open: 'never' }],
        ['list'],
    ],
    timeout: 120_000,
    expect: {
        timeout: 30_000,
    },
    use: {
        baseURL: currentEnv.baseURL,
        headless: false,
        viewport: null,
        launchOptions: {
            args: [
                '--start-maximized',
                '--start-fullscreen',
                '--disable-infobars',
            ],
        },
        actionTimeout: 15_000,
        navigationTimeout: 30_000,
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
    },
    projects: [
        {
            name: 'chromium',
            use: {
                channel: 'chrome',
            },
        },
    ],
});
