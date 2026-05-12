import { type Page, type Locator } from '@playwright/test';
import { UIHelper } from '../../utils/ui-helper';

const SELECTORS = {
    subdistrictInput: 'input[placeholder*="Kemang Raya"], input[id*="Village"], input[id*="village"], input[id*="kelurahan"], input[id*="subdistrict"]'
};

export class CustomerFormStep2Page {
    readonly page: Page;
    private uiHelper: UIHelper;

    constructor(page: Page) {
        this.page = page;
        this.uiHelper = new UIHelper(page);
    }

    async selectProvince(province: string): Promise<void> {
        console.log(`[step2]  Selecting Province: ${province}`);

        const provinceInput = this.page.locator('input[placeholder*="Province"], input[placeholder*="Provinsi"]').first();
        let inputVisible = false;
        try {
            await provinceInput.waitFor({ state: 'visible', timeout: 20_000 });
            inputVisible = true;
            console.log(`[step2]  Province input found and visible`);
        } catch {
            console.warn(`[step2]  Province input not visible after 20s`);
        }

        if (inputVisible) {
            await provinceInput.evaluate(node => node.scrollIntoView({ block: 'center' }));
            await provinceInput.evaluate(node => (node as HTMLElement).click());
            console.log(`[step2]  Clicked Province input`);
        } else {
            console.warn('[step2]  Using JS to click Province input...');
            await this.page.evaluate(() => {
                const inp = document.querySelector('input[placeholder*="Province"], input[placeholder*="Provinsi"]') as HTMLInputElement | null;
                if (inp) {
                    inp.focus();
                    inp.click();
                } else {
                    const labels = Array.from(document.querySelectorAll('label, span, div'));
                    const label = labels.find(l => l.textContent?.includes('Province'));
                    const nearInput = label?.parentElement?.querySelector('input');
                    nearInput?.click();
                }
            });
        }

        // Wait for radio dropdown to appear before picking
        await this.page.waitForFunction(
            () => document.querySelectorAll('input[type="radio"]').length > 0,
            { timeout: 10_000 }
        ).catch(() => console.warn('[step2]  Radio options did not appear for Province'));

        await this.uiHelper.pickRadio(province);

        const currentVal = await provinceInput.inputValue().catch(() => '');
        console.log(`[step2]  Province input value is now: "${currentVal}"`);

        await this.page.waitForFunction(
            () => {
                const el = document.querySelector('input[placeholder="Choose City / Regency"]') as HTMLInputElement | null;
                return el ? !el.disabled : true;
            },
            { timeout: 15_000 }
        ).catch(() => { console.warn('[step2]  City/Regency did not become enabled'); });
    }

    async selectCity(city: string): Promise<void> {
        console.log(`[step2]  Selecting City: ${city}`);
        const input = this.page.locator('input[placeholder*="City"], input[placeholder*="Kota"], input[placeholder*="Regency"]').first();
        await input.waitFor({ state: 'visible', timeout: 5_000 }).catch(() => { });

        await this.page.waitForFunction(
            () => {
                const el = document.querySelector('input[placeholder*="City"], input[placeholder*="Kota"], input[placeholder*="Regency"]') as HTMLInputElement | null;
                return el && !el.disabled && !el.classList.contains('disabled');
            },
            { timeout: 10_000 }
        ).catch(() => console.warn('[step2]  City input wait-for-enabled timed out'));

        await input.evaluate(node => node.scrollIntoView({ block: 'center' })).catch(() => { });
        await input.click({ force: true }).catch(() => { });
        await this.page.evaluate(() => {
            const el = document.querySelector('input[placeholder*="City"], input[placeholder*="Kota"], input[placeholder*="Regency"]') as HTMLInputElement | null;
            if (el) { el.focus(); el.click(); }
        });
        await this.page.waitForTimeout(500);
        await this.uiHelper.pickRadio(city);


        await this.page.waitForFunction(
            () => {
                const el = document.querySelector('input[placeholder="Choose District"]') as HTMLInputElement | null;
                return el ? !el.disabled : true;
            },
            { timeout: 15_000 }
        ).catch(() => { console.warn('[step2]  District did not become enabled'); });
    }

    async selectDistrict(district: string): Promise<void> {
        console.log(`[step2]  Selecting District: ${district}`);
        const input = this.page.locator('input[placeholder*="District"], input[placeholder*="Kecamatan"]').first();
        await input.waitFor({ state: 'visible', timeout: 5_000 }).catch(() => { });

        await this.page.waitForFunction(
            () => {
                const el = document.querySelector('input[placeholder*="District"], input[placeholder*="Kecamatan"]') as HTMLInputElement | null;
                return el && !el.disabled && !el.classList.contains('disabled');
            },
            { timeout: 10_000 }
        ).catch(() => console.warn('[step2]  District input wait-for-enabled timed out'));

        await input.evaluate(node => node.scrollIntoView({ block: 'center' })).catch(() => { });
        await input.click({ force: true }).catch(() => { });
        await this.page.evaluate(() => {
            const el = document.querySelector('input[placeholder*="District"], input[placeholder*="Kecamatan"]') as HTMLInputElement | null;
            if (el) { el.focus(); el.click(); }
        });
        await this.page.waitForTimeout(500);
        await this.uiHelper.pickRadio(district);

        // Wait for subdistrict input to become enabled after district selection
        await this.page.waitForFunction(
            () => {
                const el = document.querySelector(
                    'input[id*="Village"], input[id*="village"], input[id*="kelurahan"], input[id*="subdistrict"], input[placeholder*="Kemang Raya"]'
                ) as HTMLInputElement | null;
                return el ? !el.disabled : true;
            },
            { timeout: 10_000 }
        ).catch(() => { console.warn('[step2]  Subdistrict did not become enabled'); });
    }

    async fillSubdistrict(subdistrict: string): Promise<void> {
        await this.page.keyboard.press('Escape');
        await this.page.waitForTimeout(500);

        // Try SELECTORS constant first
        let el = this.page.locator(SELECTORS.subdistrictInput).first();
        let found = await el.isVisible({ timeout: 5000 }).catch(() => false);

        // Fallback: search by placeholder text
        if (!found) {
            el = this.page.getByPlaceholder(/kemang raya|kelurahan|subdistrict/i).first();
            found = await el.isVisible({ timeout: 3000 }).catch(() => false);
        }

        if (found) {
            await el.evaluate(node => node.scrollIntoView({ block: 'center' })).catch(() => {});
            await el.click({ force: true }).catch(() => {});
            await el.fill(subdistrict);
            console.log(`[step2]  fillSubdistrict("${subdistrict}")`);
            return;
        }

        // Last resort: DOM evaluate
        const filled = await this.page.evaluate((val) => {
            const inputs = Array.from(document.querySelectorAll('input[type="text"]')) as HTMLInputElement[];
            const target = inputs.find(i =>
                i.placeholder?.toLowerCase().includes('kemang') ||
                i.id?.toLowerCase().includes('village') ||
                i.id?.toLowerCase().includes('subdistrict') ||
                i.id?.toLowerCase().includes('kelurahan')
            );
            if (target) {
                target.focus();
                target.value = val;
                target.dispatchEvent(new Event('input', { bubbles: true }));
                target.dispatchEvent(new Event('change', { bubbles: true }));
                return true;
            }
            return false;
        }, subdistrict);

        if (filled) {
            console.log(`[step2]  fillSubdistrict via DOM evaluate ("${subdistrict}")`);
        } else {
            console.warn('[step2]  Subdistrict input not found');
        }
    }

    async fillPostalCode(postalCode: string): Promise<void> {
        const el = this.page.locator('input[placeholder="5 Digit Postal Code"]').first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
            await el.fill(postalCode);
        } else {
            await this.page.getByPlaceholder(/postal|kode.*pos/i).first().fill(postalCode);
        }
        console.log(`[step2]  fillPostalCode("${postalCode}")`);
    }

    async fillRt(rt: string): Promise<void> {
        const el = this.page.locator('input[placeholder="012"]').first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
            await el.fill(rt);
            console.log(`[step2]  fillRt("${rt}")`);
            return;
        }
        await this.page.evaluate((val: string) => {
            for (const lbl of document.querySelectorAll('label')) {
                if ((lbl.textContent?.trim() ?? '').startsWith('RT')) {
                    const inp = lbl.parentElement?.querySelector('input') as HTMLInputElement | null;
                    if (inp) { inp.value = val; inp.dispatchEvent(new Event('input', { bubbles: true })); return; }
                }
            }
        }, rt);
        console.log(`[step2]  fillRt("${rt}") via JS`);
    }

    async fillRw(rw: string): Promise<void> {
        const el = this.page.locator('input[placeholder="002"]').first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
            await el.fill(rw);
            console.log(`[step2]  fillRw("${rw}")`);
            return;
        }
        await this.page.evaluate((val: string) => {
            for (const lbl of document.querySelectorAll('label')) {
                if ((lbl.textContent?.trim() ?? '').startsWith('RW')) {
                    const inp = lbl.parentElement?.querySelector('input') as HTMLInputElement | null;
                    if (inp) { inp.value = val; inp.dispatchEvent(new Event('input', { bubbles: true })); return; }
                }
            }
        }, rw);
        console.log(`[step2]  fillRw("${rw}") via JS`);
    }

    async fillAddress(address: string): Promise<void> {
        const el = this.page.locator('textarea[placeholder="Type Address"], input[placeholder="Type Address"]').first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
            await el.fill(address);
        } else {
            await this.page.getByPlaceholder(/type address|address|alamat/i).first().fill(address);
        }
        console.log(`[step2]  fillAddress("${address}")`);
    }

    async checkSameAsKtp(): Promise<void> {
        const radio = this.page.getByRole('radio', { name: /same as ktp/i }).first();
        if (await radio.isVisible({ timeout: 3000 }).catch(() => false)) {
            await radio.evaluate(node => node.scrollIntoView({ block: 'center' })).catch(() => { });
            await radio.evaluate(node => (node as HTMLElement).click());
            console.log('[step2]  checkSameAsKtp() via radio');
            await this.page.waitForTimeout(500);
        }
    }

    async fillAddressData(data: {
        province: string;
        city: string;
        district: string;
        subdistrict?: string;
        postalCode: string;
        rt: string;
        rw: string;
        address: string;
    }): Promise<void> {
        await this.selectProvince(data.province);
        await this.selectCity(data.city);
        await this.selectDistrict(data.district);
        if (data.subdistrict) await this.fillSubdistrict(data.subdistrict);
        await this.fillPostalCode(data.postalCode);
        await this.fillRt(data.rt);
        await this.fillRw(data.rw);
        await this.fillAddress(data.address);
    }

    async clickNext(): Promise<void> {
        const nextButton = this.page.getByRole('button', { name: /next|selanjutnya|lanjut/i }).first();
        await nextButton.evaluate(node => {
            node.scrollIntoView({ block: 'center' });
            (node as HTMLElement).click();
        });
        await this.page.waitForLoadState('networkidle');
        await this.page.waitForTimeout(500);
    }
}
