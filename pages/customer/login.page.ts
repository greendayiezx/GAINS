import { type Page, type Locator, expect } from '@playwright/test';
export class LoginPage {
    readonly page: Page;
    readonly emailInput: Locator;
    readonly passwordInput: Locator;
    readonly loginButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.emailInput = page.getByPlaceholder('Email');
        this.passwordInput = page.getByPlaceholder('Password');
        this.loginButton = page.getByRole('button', { name: /login|masuk|sign in/i });
    }

    async goto(): Promise<void> {
        try {
            await this.page.goto('/login', { timeout: 60_000 });
            await this.maximizeWindow(); // Maximize immediately on open
            await this.page.waitForLoadState('networkidle');
        } catch (error) {
            const errorMsg = (error as Error).message || '';
            if (errorMsg.includes('ERR_NAME_NOT_RESOLVED') || errorMsg.includes('ERR_CONNECTION_REFUSED')) {
                throw new Error(
                    `❌ Cannot reach GAINS server. Please check:\n` +
                    `   1. Are you connected to the VPN / internal network?\n` +
                    `   2. Is the server (gains-dev-v2.aslcode.dev) currently running?\\\n` +
                    `   3. Can you access the URL in your regular browser?\n` +
                    `Original error: ${errorMsg}`
                );
            }
            throw error;
        }
    }

    async fillCredentials(email: string, password: string): Promise<void> {
        await this.emailInput.fill(email);
        await this.passwordInput.fill(password);
    }

    async login(email: string, password: string): Promise<void> {
        await this.fillCredentials(email, password);

        console.log('\n[login] Melanjutkan tanpa jeda manual reCAPTCHA');
        await Promise.all([
            this.page.waitForNavigation({ waitUntil: 'networkidle', timeout: 60_000 })
                .catch(() => { }),
            this.loginButton.click(),
        ]);
    }

    async loginWithManualCaptcha(email: string, password: string): Promise<void> {
        await this.fillCredentials(email, password);
        console.log(' JEDA: Silakan selesaikan reCAPTCHA secara manual, lalu klik "Resume" di Playwright Inspector.');
        await this.page.pause();
        await this.loginButton.click();
    }

    async maximizeWindow(): Promise<void> {
        try {
            const session = await this.page.context().newCDPSession(this.page);
            const { windowId } = await session.send('Browser.getWindowForTarget');
            await session.send('Browser.setWindowBounds', {
                windowId,
                bounds: { windowState: 'maximized' },
            });
            console.log('[login]  Jendela dimaksimalkan via CDP');
        } catch (e) {
            console.warn('[login]  Gagal memaksimalkan via CDP, menggunakan viewport fallback');
            try {
                await this.page.setViewportSize({ width: 1920, height: 1080 });
            } catch {
            }
        }
    }

    async verifyLoginSuccess(): Promise<void> {
        try {
            await this.page.waitForURL('**/home', { timeout: 60_000 });
        } catch (e) {
            const url = this.page.url();
            if (url.includes('/home')) {
                console.log('[login] Sudah berada di halaman /home');
                await this.maximizeWindow();
                return;
            }
            const specificErrors = this.page.locator('.invalid-feedback, .alert-danger');
            const errors = await specificErrors.allInnerTexts().catch(() => []);
            const filteredErrors = errors.map(t => t.trim()).filter(t => t.length > 3);
            if (filteredErrors.length > 0) {
                throw new Error(`Login failed: ${filteredErrors.join(' | ')}`);
            }
            throw new Error(`Login timed out after 60s. Current URL: ${url}`);
        }
        await expect(this.page).toHaveURL(/\/home/);
        await this.maximizeWindow();
    }
}
