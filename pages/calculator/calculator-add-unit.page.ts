import { type Page } from '@playwright/test';
import { UIHelper } from '../../utils/ui-helper';

const SELECTORS = {
    addUnitBtn: 'button:has-text("Add Unit")',
    catalogTab: '[role="tab"]:has-text("Catalog")',
    unitItem: 'tr[class*="unit"]'
};

export class CalculatorAddUnitPage {
    readonly page: Page;
    private uiHelper: UIHelper;

    constructor(page: Page) {
        this.page = page;
        this.uiHelper = new UIHelper(page);
    }

    async clickAddUnit(): Promise<void> {
        console.log('[add-unit]  Mencari tombol Add Unit...');

        const addUnitClicked = await this.page.evaluate(() => {
            const allElements = Array.from(document.querySelectorAll('a, button, span, div'));
            for (const el of allElements) {
                const text = el.textContent?.trim().replace(/\s+/g, ' ') ?? '';
                if (/add\s*unit|\+\s*unit/i.test(text) && text.length < 30) {
                    (el as HTMLElement).click();
                    return true;
                }
            }
            return false;
        });

        if (addUnitClicked) {
            console.log('[add-unit] Tombol Add Unit berhasil diklik');
        } else {
            const el = this.page.locator(SELECTORS.addUnitBtn).first();
            if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
                await el.click();
                console.log(`[add-unit] Tombol Add Unit diklik via selector: ${SELECTORS.addUnitBtn}`);
            }
        }

        await this.page.waitForTimeout(2000);
        await this.page.waitForLoadState('networkidle').catch(() => { });
    }

    async clickCatalogTab(): Promise<void> {
        console.log('[add-unit]  Mencari tab Catalog...');

        const catalogClicked = await this.page.evaluate(() => {
            const tabs = Array.from(document.querySelectorAll('a, button, span, div, li, [role="tab"]'));
            for (const tab of tabs) {
                const text = tab.textContent?.trim() ?? '';
                if (/^catalog$/i.test(text) || /katalog/i.test(text)) {
                    (tab as HTMLElement).click();
                    return true;
                }
            }
            return false;
        });

        if (catalogClicked) {
            console.log('[add-unit]  Tab Catalog diklik');
        } else {
            const tabLocator = this.page.locator(SELECTORS.catalogTab).first();
            if (await tabLocator.isVisible({ timeout: 3000 }).catch(() => false)) {
                await tabLocator.click();
                console.log('[add-unit]  Tab Katalog diklik');
            }
        }

        await this.page.waitForTimeout(2000);
        await this.page.waitForLoadState('networkidle').catch(() => { });
    }

    async selectRandomUnit(): Promise<string> {
        console.log('[add-unit]  Memilih unit secara acak dari katalog...');
        await this.page.waitForTimeout(2000);

        const terpilihUnit = await this.page.evaluate(() => {
            const items = document.querySelectorAll('tr[class*="unit"]');
            if (items.length > 0) {
                const randomIndex = Math.floor(Math.random() * Math.min(items.length, 10));
                const item = items[randomIndex] as HTMLElement;
                const addBtn = item.querySelector('button, a, [class*="btn"]') as HTMLElement | null;
                if (addBtn) {
                    addBtn.click();
                    return item.textContent?.trim().slice(0, 100) ?? 'unknown unit';
                }
                item.click();
                return item.textContent?.trim().slice(0, 100) ?? 'unknown unit';
            }
            return null;
        });

        if (terpilihUnit) {
            console.log(`[add-unit]  Unit yang dipilih: ${terpilihUnit}`);
        } else {
            console.warn('[add-unit]  Tidak ada unit ditemukan di katalog. Mencoba pendekatan alternatif...');

            const rows = this.page.locator('table tbody tr, [class*="card"]').filter({ hasNotText: /no data|empty/i });
            const count = await rows.count();
            if (count > 0) {
                const randomIdx = Math.floor(Math.random() * Math.min(count, 10));
                const row = rows.nth(randomIdx);
                const actionBtn = row.locator('button, a[class*="btn"]').first();
                if (await actionBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
                    await actionBtn.click();
                } else {
                    await row.click();
                }
                const text = await row.innerText().catch(() => 'unknown');
                console.log(`[add-unit]  Unit terpilih via alternatif: ${text.slice(0, 80)}`);
            }
        }

        await this.page.waitForTimeout(1500);
        return terpilihUnit ?? 'unknown';
    }

    async checkBPKB(): Promise<void> {
        console.log('[add-unit]  Memeriksa BPKB...');

        const checked = await this.page.evaluate(() => {
            const allLabels = Array.from(document.querySelectorAll('label, span, div'));
            for (const label of allLabels) {
                const text = label.textContent?.trim() ?? '';
                if (/^BPKB$/i.test(text) || text === 'BPKB') {
                    const checkbox = label.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
                    if (checkbox && !checkbox.checked) {
                        checkbox.click();
                        return 'clicked-inner';
                    }

                    let el: Element | null = label;
                    for (let i = 0; i < 4; i++) {
                        el = el?.parentElement ?? null;
                        if (!el) break;
                        const cb = el.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
                        if (cb && !cb.checked) {
                            cb.click();
                            return 'clicked-parent';
                        }
                    }
                    (label as HTMLElement).click();
                    return 'clicked-label';
                }
            }
            return 'not-found';
        });

        console.log(`[add-unit] BPKB checkbox → ${checked}`);

        if (checked === 'not-found') {
            // Playwright fallback
            const bpkbCheckbox = this.page.locator('label:has-text("BPKB"), text=BPKB').first();
            if (await bpkbCheckbox.isVisible({ timeout: 3000 }).catch(() => false)) {
                await bpkbCheckbox.click();
                console.log('[add-unit]  BPKB dicentang via Playwright locator');
            }
        }

        await this.page.waitForTimeout(300);
    }

    async checkSTNK(): Promise<void> {
        console.log('[add-unit]  Memeriksa STNK...');

        const checked = await this.page.evaluate(() => {
            const allLabels = Array.from(document.querySelectorAll('label, span, div'));
            for (const label of allLabels) {
                const text = label.textContent?.trim() ?? '';
                if (/^STNK$/i.test(text) || text === 'STNK') {
                    const checkbox = label.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
                    if (checkbox && !checkbox.checked) {
                        checkbox.click();
                        return 'clicked-inner';
                    }

                    let el: Element | null = label;
                    for (let i = 0; i < 4; i++) {
                        el = el?.parentElement ?? null;
                        if (!el) break;
                        const cb = el.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
                        if (cb && !cb.checked) {
                            cb.click();
                            return 'clicked-parent';
                        }
                    }

                    (label as HTMLElement).click();
                    return 'clicked-label';
                }
            }
            return 'not-found';
        });

        console.log(`[add-unit] STNK checkbox → ${checked}`);

        if (checked === 'not-found') {
            const stnkCheckbox = this.page.locator('label:has-text("STNK"), text=STNK').first();
            if (await stnkCheckbox.isVisible({ timeout: 3000 }).catch(() => false)) {
                await stnkCheckbox.click();
                console.log('[add-unit]  STNK dicentang via Playwright locator');
            }
        }

        await this.page.waitForTimeout(300);
    }

    async checkUnitDocuments(): Promise<void> {
        console.log('[add-unit]  Memeriksa dokumen unit (BPKB & STNK)...');
        await this.checkBPKB();
        await this.checkSTNK();
        console.log('[add-unit]  Dokumen unit telah diperiksa');
    }

    async addUnitFromCatalog(): Promise<string> {
        await this.clickAddUnit();
        await this.clickCatalogTab();
        const unitName = await this.selectRandomUnit();
        await this.checkUnitDocuments();
        return unitName;
    }
}
