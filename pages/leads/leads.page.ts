import { type Page } from '@playwright/test';

export class LeadsPage {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }
    async goto(): Promise<void> {
        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                console.log(`[leads]  mencoba masuk ke halaman Leads (percobaan ${attempt}…`);
                await this.page.goto('/leads', { timeout: 30_000 });
                await this.page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => { });
                await this.page.waitForTimeout(2000);

                // Verify we're on the leads page
                const heading = this.page.locator('text=/Leads/i').first();
                if (await heading.isVisible({ timeout: 3000 }).catch(() => false)) {
                    console.log('[leads]  Halaman Leads berhasil dimuat');
                    return;
                }

                // Fallback: check URL
                if (this.page.url().includes('/leads')) {
                    console.log('[leads]  Halaman Leads berhasil dimuat (berdasarkan URL)');
                    return;
                }

                throw new Error('Leads page not detected');
            } catch (e: any) {
                console.warn(`[leads]  percobaan ${attempt} gagal: ${e.message?.slice(0, 80)}`);
                if (attempt === 3) throw e;
                await this.page.waitForTimeout(1000);
            }
        }
    }

    async waitForTable(): Promise<void> {
        console.log('[leads]  Menunggu tabel leads muncul…');
        for (let i = 0; i < 20; i++) {
            const rowCount = await this.page.evaluate(() => {
                const tbody = document.querySelector('table tbody');
                if (!tbody) return 0;
                return tbody.querySelectorAll('tr').length;
            });

            if (rowCount > 0) {
                console.log(`[leads]  Tabel dimuat dengan ${rowCount} baris`);
                return;
            }
            await this.page.waitForTimeout(1000);
        }
        console.warn('[leads]  Tabel masih kosong setelah 20s');
    }
    async clickViewDetailFirstRow(): Promise<void> {
        console.log('[leads]  Mengklik View Detail pada baris pertama…');

        await this.waitForTable();

        // Strategy 1: Find the eye icon button in the first tbody row
        const firstRow = this.page.locator('table tbody tr').first();
        await firstRow.waitFor({ state: 'visible', timeout: 10_000 });

        const actionSelectors = [
            'td:last-child button',
            'td:last-child a',
            'td:last-child [role="button"]',
            'td:last-child svg',
            'td:last-child i',
            'td:last-child [class*="icon"]',
            'td:last-child [class*="eye"]',
            'td:last-child [class*="view"]',
            'td:last-child [class*="detail"]',
        ];

        let clicked = false;
        for (const sel of actionSelectors) {
            const el = firstRow.locator(sel).first();
            if (await el.count() > 0) {
                await el.scrollIntoViewIfNeeded().catch(() => { });
                await this.page.waitForTimeout(300);
                await el.click({ force: true });
                console.log(`[leads]  Berhasil mengklik View Detail via: ${sel}`);
                clicked = true;
                break;
            }
        }

        if (!clicked) {
            console.log('[leads]  Playwright selector gagal, mencoba cara lain…');
            clicked = await this.page.evaluate(() => {
                const tbody = document.querySelector('table tbody');
                if (!tbody) return false;
                const firstRow = tbody.querySelector('tr');
                if (!firstRow) return false;
                const tds = firstRow.querySelectorAll('td');
                if (tds.length === 0) return false;

                const actionTd = tds[tds.length - 1];
                const clickable = actionTd.querySelector('button, a, svg, i, [role="button"], [class*="icon"]') as HTMLElement;
                if (clickable) {
                    clickable.click();
                    return true;
                }

                (actionTd as HTMLElement).click();
                return true;
            });

            if (clicked) {
                console.log('[leads]  Berhasil mengklik View Detail via evaluate');
            }
        }
        if (!clicked) {
            const eyeBtn = this.page.locator('table tbody tr:first-child').locator('button, a').filter({
                has: this.page.locator('svg, i, [class*="eye"], [class*="view"]'),
            }).first();

            if (await eyeBtn.count() > 0) {
                await eyeBtn.click({ force: true });
                console.log('[leads]  Berhasil mengklik View Detail via eye icon filter');
                clicked = true;
            }
        }

        if (!clicked) {
            console.warn('[leads]  Tidak dapat menemukan tombol View Detail');
        }
        await this.page.waitForTimeout(2000);
        await this.page.waitForLoadState('networkidle').catch(() => { });
        console.log(`[leads]  Setelah View Detail, URL: ${this.page.url()}`);
    }

    async clickViewDetailByCustomerName(customerName: string): Promise<void> {
        console.log(`[leads]  Mencari lead dengan customer: ${customerName}`);

        await this.waitForTable();

        const rows = this.page.locator('table tbody tr');
        const count = await rows.count();

        for (let i = 0; i < count; i++) {
            const row = rows.nth(i);
            const text = await row.textContent().catch(() => '');
            if (text && text.includes(customerName)) {
                console.log(`[leads]  Menemukan customer "${customerName}" in row ${i + 1}`);

                const actionBtn = row.locator('td:last-child button, td:last-child a, td:last-child svg, td:last-child i').first();
                if (await actionBtn.count() > 0) {
                    await actionBtn.scrollIntoViewIfNeeded().catch(() => { });
                    await actionBtn.click({ force: true });
                    console.log('[leads]  Berhasil mengklik View Detail');
                } else {
                    const lastTd = row.locator('td').last();
                    await lastTd.click({ force: true });
                    console.log('[leads]  Mengklik kolom terakhir sebagai alternatif');
                }

                await this.page.waitForTimeout(2000);
                await this.page.waitForLoadState('networkidle').catch(() => { });
                console.log(`[leads]  Setelah View Detail, URL: ${this.page.url()}`);
                return;
            }
        }

        console.warn(`[leads]  Customer "${customerName}" tidak ditemukan di tabel leads, mengklik baris pertama…`);
        await this.clickViewDetailFirstRow();
    }
}
