import { type Page } from '@playwright/test';


export class LeadDetailPage {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    async verifyOnLeadDetailPage(): Promise<void> {
        console.log('[lead-detail]  Memverifikasi halaman Lead Detail…');

        const indicators = [
            'text=/Lead Detail/i',
            'text=/Leads ID/i',
            'text=/Informasi Pengajuan/i',
        ];

        let found = false;
        for (const sel of indicators) {
            const el = this.page.locator(sel).first();
            if (await el.isVisible({ timeout: 5000 }).catch(() => false)) {
                console.log(`[lead-detail]  Halaman Lead Detail terkonfirmasi via: ${sel}`);
                found = true;
                break;
            }
        }

        if (!found) {
            console.warn('[lead-detail]  Tidak dapat memverifikasi halaman Lead Detail, tetap melanjutkan…');
        }
    }


    async getLeadsId(): Promise<string> {
        const leadsIdEl = this.page.locator('text=/Leads ID/i').first();
        if (await leadsIdEl.isVisible({ timeout: 5000 }).catch(() => false)) {
            const id = await this.page.evaluate(() => {
                const allEls = Array.from(document.querySelectorAll('div, span, p, h1, h2, h3, h4, h5, h6'));
                for (const el of allEls) {
                    const text = el.textContent?.trim() ?? '';
                    const match = text.match(/Leads\s*ID\s*(\d+)/i);
                    if (match) return match[1];
                }
                return '';
            });
            console.log(`[lead-detail]  Leads ID: ${id}`);
            return id;
        }
        return '';
    }

    async clickUpdateData(): Promise<void> {
        console.log('[lead-detail]  Mencari tombol "Update Data"…');

        await this.page.evaluate(() => {
            window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
        });
        await this.page.waitForTimeout(1000);

        const updateSelectors = [
            'button:has-text("Update Data")',
            'a:has-text("Update Data")',
            '[class*="btn"]:has-text("Update Data")',
            'button:has-text("update data")',
            'button:has-text("Update")',
        ];

        let clicked = false;
        for (const sel of updateSelectors) {
            const el = this.page.locator(sel).first();
            if (await el.isVisible({ timeout: 3000 }).catch(() => false)) {
                await el.scrollIntoViewIfNeeded().catch(() => { });
                await this.page.waitForTimeout(300);

                await Promise.all([
                    this.page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => { }),
                    el.click(),
                ]);

                console.log(`[lead-detail]  Tombol "Update Data" diklik via: ${sel}`);
                clicked = true;
                break;
            }
        }

        if (!clicked) {
            console.log('[lead-detail]  Mencoba cara lain untuk klik "Update Data"…');
            clicked = await this.page.evaluate(() => {
                const buttons = Array.from(document.querySelectorAll('button, a, [role="button"]'));
                for (const btn of buttons) {
                    const text = btn.textContent?.trim().replace(/\s+/g, ' ') ?? '';
                    if (/update\s*data/i.test(text) && text.length < 30) {
                        (btn as HTMLElement).scrollIntoView({ block: 'center' });
                        (btn as HTMLElement).click();
                        return true;
                    }
                }
                return false;
            });

            if (clicked) {
                console.log('[lead-detail]  Tombol "Update Data" diklik via evaluate');
            }
        }

        if (!clicked) {
            console.warn('[lead-detail]  Tidak dapat menemukan tombol "Update Data"');
        }

        if (!this.page.isClosed()) {
            await this.page.waitForTimeout(3000);
            await this.page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => { });
            console.log(`[lead-detail]  Setelah Update Data, URL: ${this.page.url()}`);
        } else {
            console.warn('[lead-detail]  Halaman tertutup setelah klik Update Data');
        }
    }

    async clickTutup(): Promise<void> {
        console.log('[lead-detail]  Mengklik "Tutup"…');
        const btn = this.page.locator('button:has-text("Tutup")').first();
        if (await btn.isVisible({ timeout: 3000 }).catch(() => false)) {
            await btn.click();
            console.log('[lead-detail]  Berhasil mengklik Tutup');
        } else {
            console.warn('[lead-detail]  Tombol Tutup tidak ditemukan');
        }
        await this.page.waitForTimeout(1000);
    }


    async clickTolak(): Promise<void> {
        console.log('[lead-detail]  Mengklik "Tolak"…');
        const btn = this.page.locator('button:has-text("Tolak")').first();
        if (await btn.isVisible({ timeout: 3000 }).catch(() => false)) {
            await btn.click();
            console.log('[lead-detail]  Berhasil mengklik Tolak');
        } else {
            console.warn('[lead-detail]  Tombol Tolak tidak ditemukan');
        }
        await this.page.waitForTimeout(1000);
    }
}
