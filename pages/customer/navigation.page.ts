import { type Page } from '@playwright/test';
import { UIHelper } from '../../utils/ui-helper';

const SELECTORS = {
    addCustomerBtn: 'a:has-text("+ Customer")'
};

export class NavigationPage {
    readonly page: Page;
    private uiHelper: UIHelper;

    constructor(page: Page) {
        this.page = page;
        this.uiHelper = new UIHelper(page);
    }

    async goToCustomerPage(): Promise<void> {
        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                console.log(`[nav]  mencoba masuk ke halaman Customer (percobaan ${attempt}...`);
                await this.page.goto('/customers/data', { timeout: 30_000 });
                await this.page.waitForLoadState('networkidle', { timeout: 15_000 });
                console.log('[nav]  Berhasil masuk ke halaman Customer');
                return;
            } catch (e: any) {
                console.warn(`[nav]  mencoba masuk ke halaman Customer (percobaan ${attempt} failed: ${e.message?.slice(0, 80)}`);
                if (attempt === 3) throw e;
                await this.page.waitForTimeout(1000);
            }
        }
    }

    async clickAddCustomer(): Promise<void> {
        await this.page.waitForLoadState('networkidle');
        await this.page.waitForTimeout(1000);

        const primaryBtn = this.page.locator('#btn-add-customer-split, button:has-text("+ Customer"), .btn-action-primary:has-text("Customer")').first();
        
        if (await primaryBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
            await primaryBtn.evaluate(node => node.scrollIntoView({ block: 'center' })).catch(() => {});
            await primaryBtn.evaluate(node => (node as HTMLElement).click());
            console.log('[nav]  Berhasil mengklik tombol + Customer via primary locator');
            await this.page.waitForLoadState('networkidle');
            await this.page.waitForTimeout(1500);
            return;
        }

        console.log('[nav]  Fallback evaluate mencari tombol + Customer...');
        const found = await this.page.evaluate(() => {
            const allElements = document.querySelectorAll('a, button, span, div');
            for (const el of allElements) {
                const text = el.textContent?.trim().replace(/\s+/g, ' ') ?? '';
                if (text === '+ Customer' || text.includes('+ Customer')) {
                    const style = window.getComputedStyle(el);
                    if (style.display !== 'none' && style.visibility !== 'hidden') {
                        (el as HTMLElement).click();
                        return true;
                    }
                }
            }
            return false;
        });

        if (found) {
            console.log('[nav]  Berhasil mengklik tombol + Customer via JS fallback');
            await this.page.waitForLoadState('networkidle');
            await this.page.waitForTimeout(1500);
            return;
        }

        console.warn('[nav]  Gagal menemukan tombol + Customer! Membuka inspector...');
        await this.page.pause();
    }

    async navigateToCreateCustomer(): Promise<void> {
        await this.goToCustomerPage();
        await this.clickAddCustomer();
    }

    async goToCalculatorPage(): Promise<void> {
        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                console.log(`[nav]  mencoba masuk ke halaman Calculator (percobaan ${attempt}...`);
                await this.page.goto('/v3/loan-calculator', { timeout: 30_000 });
                await this.page.waitForLoadState('networkidle', { timeout: 15_000 });

                const is404 = await this.page.locator('text=/page can.*t be found|404|not found/i').isVisible({ timeout: 2000 }).catch(() => false);
                if (is404) {
                    throw new Error('Calculator page returned 404');
                }

                console.log('[nav]  Berhasil masuk ke halaman Calculator');
                return;
            } catch (e: any) {
                console.warn(`[nav]  mencoba masuk ke halaman Calculator (percobaan ${attempt} failed: ${e.message?.slice(0, 80)}`);
                if (attempt === 3) {
                    console.log('[nav]  Mencoba klik sidebar sebagai alternatif...');
                    await this.clickCalculatorSidebar();
                    return;
                }
                await this.page.waitForTimeout(1000);
            }
        }
    }

    private async clickCalculatorSidebar(): Promise<void> {
        await this.page.goto('/home', { timeout: 30_000 });
        await this.page.waitForLoadState('networkidle', { timeout: 15_000 });
        await this.page.waitForTimeout(1000);

        const sidebarClicked = await this.page.evaluate(() => {
            const links = Array.from(document.querySelectorAll('a.sidebar-link, a[href*="calculator"], a[href*="Calculator"]'));
            for (const link of links) {
                const text = link.textContent?.trim() ?? '';
                const href = (link as HTMLAnchorElement).href ?? '';
                if (text.includes('Calculator') || href.includes('calculator') || href.includes('loan-calculator')) {
                    (link as HTMLElement).click();
                    return `clicked:${href}`;
                }
            }

            const spans = Array.from(document.querySelectorAll('span, div'));
            for (const span of spans) {
                const text = span.textContent?.trim() ?? '';
                if (text === 'Calculator') {
                    (span as HTMLElement).click();
                    return `clicked-span:${text}`;
                }
            }

            return 'not-found';
        });

        console.log(`[nav] Klik sidebar Calculator → ${sidebarClicked}`);

        if (sidebarClicked === 'not-found') {
            // Playwright locator fallback
            const calcLink = this.page.locator('a[href*="loan-calculator"], a[href*="calculator"]').first();
            if (await calcLink.isVisible({ timeout: 3000 }).catch(() => false)) {
                await calcLink.click();
                console.log('[nav]  Berhasil mengklik Calculator (locator Playwright)');
            } else {
                // Try clicking by text
                const calcText = this.page.locator('text=Calculator').first();
                if (await calcText.isVisible({ timeout: 3000 }).catch(() => false)) {
                    await calcText.click();
                    console.log('[nav]  Berhasil mengklik Calculator berdasarkan teks');
                } else {
                    console.log('[nav]  Menu Calculator tidak ditemukan. Jeda for manual action...');
                    await this.page.pause();
                }
            }
        }

        await this.page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => { });
        await this.page.waitForTimeout(2000);
    }

    async navigateToCalculator(): Promise<void> {
        await this.goToCalculatorPage();
        await this.page.waitForTimeout(2000);
        console.log(`[nav]  URL halaman Calculator: ${this.page.url()}`);
    }

    async navigateToLeads(): Promise<void> {
        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                console.log(`[nav]  mencoba navigasi ke Leads (percobaan ${attempt}…`);
                await this.page.goto('/v2/leads-monitoring/data', { timeout: 30_000 });
                await this.page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => { });
                await this.page.waitForTimeout(2000);
                console.log('[nav]  Berhasil navigasi ke halaman Leads');
                return;
            } catch (e: any) {
                console.warn(`[nav]  mencoba navigasi ke Leads (percobaan ${attempt} failed: ${e.message?.slice(0, 80)}`);
                if (attempt === 3) throw e;
                await this.page.waitForTimeout(1000);
            }
        }
    }

    async navigateToDataPengajuan(): Promise<void> {
        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                if (this.page.isClosed()) {
                    throw new Error('Page is closed — cannot navigate');
                }
                console.log(`[nav]  mencoba navigasi ke Data Pengajuan (percobaan ${attempt}…`);
                await this.page.goto('/v2/loan-application/data', { timeout: 30_000 });
                await this.page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => { });
                await this.page.waitForTimeout(2000);
                console.log('[nav]  Berhasil navigasi ke Data Pengajuan');
                return;
            } catch (e: any) {
                console.warn(`[nav]  mencoba navigasi ke Data Pengajuan (percobaan ${attempt} failed: ${e.message?.slice(0, 80)}`);
                if (attempt === 3) throw e;
                if (!this.page.isClosed()) {
                    await this.page.waitForTimeout(1000);
                }
            }
        }
    }
}
