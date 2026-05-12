import { type Page } from '@playwright/test';
import { UIHelper } from '../../utils/ui-helper';

const SELECTORS = {
    addCustomerBtn: 'button:has-text("Add Customer")',
    searchInput: 'input[placeholder*="NIK"]',
    modalInput: '[class*="modal"] input[type="text"]',
    searchBtn: 'button:has-text("Search")',
    tableFirstRow: 'table tbody tr',
    firstCardItem: '[class*="result"] [class*="item"]'
};

export class CalculatorAddCustomerPage {
    readonly page: Page;
    private uiHelper: UIHelper;

    constructor(page: Page) {
        this.page = page;
        this.uiHelper = new UIHelper(page);
    }

    async clickAddCustomer(): Promise<void> {
        console.log('[add-customer]  Mencari tombol Add Customer...');

        const addCustomerClicked = await this.page.evaluate(() => {
            const allElements = Array.from(document.querySelectorAll('a, button, span, div'));
            for (const el of allElements) {
                const text = el.textContent?.trim().replace(/\s+/g, ' ') ?? '';
                if (/add\s*customer|\+\s*customer/i.test(text) && text.length < 30) {
                    (el as HTMLElement).click();
                    return true;
                }
            }
            return false;
        });

        if (addCustomerClicked) {
            console.log('[add-customer]  Tombol Add Customer diklik');
        } else {
            const el = this.page.locator(SELECTORS.addCustomerBtn).first();
            if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
                await el.scrollIntoViewIfNeeded();
                await this.page.waitForTimeout(500);
                await el.click();
                console.log(`[add-customer] ✅ Clicked Add Customer via selector: ${SELECTORS.addCustomerBtn}`);
            }
        }

        await this.page.waitForTimeout(2000);
        await this.page.waitForLoadState('networkidle').catch(() => { });
    }

    async searchByNIK(nik: string): Promise<void> {
        console.log(`[add-customer]  Mencari customer berdasarkan NIK: ${nik}`);

        const input = this.page.locator(SELECTORS.searchInput).first();
        if (await input.isVisible({ timeout: 2000 }).catch(() => false)) {
            await input.clear();
            await input.fill(nik);
            console.log(`[add-customer]  Mengetik NIK di input: ${SELECTORS.searchInput}`);
        } else {
            console.log('[add-customer]  Mencoba input pencarian alternatif...');
            const modalInput = this.page.locator(SELECTORS.modalInput).first();
            if (await modalInput.isVisible({ timeout: 1000 }).catch(() => false)) {
                await modalInput.clear();
                await modalInput.fill(nik);
                console.log(`[add-customer]  Mengetik NIK di input modal`);
            } else {
                console.warn('[add-customer]  Tidak dapat menemukan input pencarian. Mencoba getByLabel...');
                const labelInput = this.page.getByLabel(/nik|ktp|search|cari/i).first();
                await labelInput.fill(nik);
            }
        }

        await this.page.waitForTimeout(500);

        const searchBtn = this.page.locator(SELECTORS.searchBtn).first();

        if (await searchBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
            await searchBtn.click();
            console.log('[add-customer]  Tombol Search diklik');
        } else {
            await this.page.keyboard.press('Enter');
            console.log('[add-customer]  Menekan Enter for mencari');
        }

        await this.page.waitForTimeout(3000);
        await this.page.waitForLoadState('networkidle').catch(() => { });
    }

    async selectCustomerFromResults(expectedNik: string): Promise<void> {
        const nikDigits = expectedNik.replace(/\D/g, '');
        console.log('[add-customer]  Memilih customer dari hasil pencarian...');

        await this.page.waitForTimeout(2000);

        const terpilih = await this.page.evaluate((digits: string) => {
            const clickRow = (item: HTMLElement): string => {
                const actionBtn = item.querySelector(
                    'button:not([disabled]), a[class*="btn"]'
                ) as HTMLElement | null;
                if (actionBtn) {
                    const btnText = actionBtn.textContent?.trim().toLowerCase() ?? '';
                    if (btnText.includes('select') || btnText.includes('pilih') ||
                        btnText.includes('add') || btnText.includes('choose') ||
                        btnText.includes('+')) {
                        actionBtn.click();
                        return `clicked-action-btn:${btnText}`;
                    }
                    actionBtn.click();
                    return `clicked-first-btn:${actionBtn.textContent?.trim()}`;
                }
                item.click();
                return `clicked-row:${item.textContent?.trim().slice(0, 80)}`;
            };

            const tableRows = Array.from(document.querySelectorAll('table tbody tr')) as HTMLElement[];
            for (const row of tableRows) {
                const tds = row.querySelectorAll('td');
                if (tds.length === 0) continue;
                const style = window.getComputedStyle(row);
                if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
                return clickRow(row);
            }

            const candidates = Array.from(
                document.querySelectorAll(
                    '[class*="result"] [class*="item"], [class*="customer-item"], [class*="list-group-item"], [class*="card"]'
                )
            ) as HTMLElement[];
            for (const el of candidates) {
                const style = window.getComputedStyle(el);
                if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
                return clickRow(el);
            }

            return 'not-found';
        }, nikDigits);

        console.log(`[add-customer] Select result → ${terpilih}`);

        if (terpilih === 'not-found') {
            const firstRow = this.page.locator(SELECTORS.tableFirstRow).first();
            if (await firstRow.isVisible({ timeout: 4000 }).catch(() => false)) {
                const btn = firstRow.locator('button, a').first();
                if (await btn.isVisible({ timeout: 1000 }).catch(() => false)) {
                    await btn.click();
                } else {
                    await firstRow.click();
                }
                console.log('[add-customer]  Memilih baris hasil pertama (alternatif)');
            } else {
                const firstCard = this.page
                    .locator(SELECTORS.firstCardItem)
                    .first();
                if (await firstCard.isVisible({ timeout: 2000 }).catch(() => false)) {
                    await firstCard.click();
                    console.log('[add-customer]  Memilih card/item hasil pertama (alternatif)');
                } else {
                    throw new Error(
                        `[add-customer] Tidak menemukan hasil pencarian for NIK ${nikDigits}. ` +
                        'Kemungkinan pencarian belum menghasilkan data atau selector hasil berubah.'
                    );
                }
            }
        }

        await this.page.waitForTimeout(1500);
        await this.page.waitForLoadState('networkidle').catch(() => { });
    }

    async addCustomerByNIK(nik: string): Promise<void> {
        console.log(`[add-customer]  Memulai proses Add Customer dengan NIK: ${nik}`);
        await this.clickAddCustomer();
        await this.searchByNIK(nik);
        await this.selectCustomerFromResults(nik);
        console.log('[add-customer]  Customer berhasil ditambahkan');
    }
}
