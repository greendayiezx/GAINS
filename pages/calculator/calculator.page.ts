import { type Page, type Locator } from '@playwright/test';
import { UIHelper } from '../../utils/ui-helper';

const SELECTORS = {
    ktpInput: '#newKtpNik',
    addCustomerBtn: 'button:has-text("Add Customer")',
    submissionSummary: 'h2:has-text("Submission Summary")',
    calculateBtn: 'button:has-text("Calculate")',
    leadsBtn: 'button:has-text("Leads")'
};

export class CalculatorPage {
    readonly page: Page;
    private uiHelper: UIHelper;

    constructor(page: Page) {
        this.page = page;
        this.uiHelper = new UIHelper(page);
    }


    async fillLatestKtpOnCalculator(ktp: string): Promise<void> {
        const ktpDigits = ktp.replace(/\D/g, '');
        if (ktpDigits.length !== 16) {
            throw new Error(`[calculator] fillLatestKtpOnCalculator: No KTP harus 16 digit, dapat: "${ktp}"`);
        }

        console.log(`[calculator]  Mengisi No KTP di Calculator: ${ktpDigits}`);

        await this.scrollToAddCustomer();

        let input = this.page.locator(SELECTORS.ktpInput).first();
        if (!(await input.isVisible({ timeout: 3000 }).catch(() => false))) {
            const byPlaceholder = this.page.locator('input[placeholder*="KTP" i], input[placeholder*="NIK" i]').first();
            if (await byPlaceholder.isVisible({ timeout: 1000 }).catch(() => false)) {
                input = byPlaceholder;
            }
        }

        if (!(await input.isVisible({ timeout: 1000 }).catch(() => false))) {
            const label = this.page.locator('label').filter({ hasText: /^No KTP$|^NIK$/i }).first();
            if (await label.isVisible({ timeout: 2000 }).catch(() => false)) {
                const container = label.locator('..');
                input = container.locator('input[type="text"], input:not([type="checkbox"]):not([type="radio"])').first();
            }
        }

        await input.waitFor({ state: 'visible', timeout: 10_000 });
        await input.scrollIntoViewIfNeeded().catch(() => { });
        await input.click({ force: true });
        await input.fill(ktpDigits);

        await input.press('Enter').catch(async () => {
            await this.page.keyboard.press('Enter');
        });

        const detectedText = this.page.locator('text=/detected/i').first();
        const notDetectedText = this.page.locator('text=/not\\s*detected/i').first();

        for (let i = 0; i < 30; i++) {
            if (this.page.isClosed()) throw new Error('[calculator] fillLatestKtpOnCalculator: halaman tertutup saat menunggu detected');

            if (await detectedText.isVisible({ timeout: 500 }).catch(() => false)) {
                console.log('[calculator]  KTP ter-detect');
                return;
            }

            if (await notDetectedText.isVisible({ timeout: 500 }).catch(() => false)) {
                throw new Error(`[calculator]  KTP ${ktpDigits} not detected di Calculator`);
            }

            const nameFilled = await this.page
                .locator('input[placeholder*="Customer Name" i], input[name*="customerName" i]')
                .first()
                .inputValue()
                .catch(() => '');
            if (nameFilled && nameFilled.trim().length > 1) {
                console.log('[calculator]  Field customer terisi setelah input KTP');
                return;
            }

            await this.uiHelper.sleep(1000);
        }

        console.warn('[calculator]  Timeout menunggu KTP ter-detect; lanjutkan flow (mungkin UI tidak menampilkan teks detected)');
    }

    async selectFamilyProduct(value: string): Promise<void> {
        console.log(`[calculator]  Memilih Family Product: ${value}`);
        await this.uiHelper.selectCustomDropdown(/family\s*product/i, value);
        await this.page.waitForTimeout(1000);
    }

    async selectProductName(value: string): Promise<void> {
        console.log(`[calculator]  Memilih Product Name: ${value}`);
        await this.uiHelper.selectCustomDropdown(/product\s*name/i, value);
        await this.page.waitForTimeout(1000);
    }

    async selectVehicleType(value: string): Promise<void> {
        console.log(`[calculator]  Memilih Vehicle Type: ${value}`);
        await this.uiHelper.selectCustomDropdown(/vehicle\s*type/i, value);
        await this.page.waitForTimeout(1000);
    }

    async selectBranch(value: string): Promise<void> {
        console.log(`[calculator]  Memilih Branch: ${value}`);
        await this.uiHelper.selectCustomDropdown(/branch/i, value);
        await this.page.waitForTimeout(1000);
    }

    async selectPackageType(value: string): Promise<void> {
        console.log(`[calculator]  Memilih Package Type: ${value}`);
        await this.uiHelper.selectCustomDropdown(/package\s*type/i, value);
        await this.page.waitForTimeout(1000);
    }

    async selectTenor(value: string): Promise<void> {
        console.log(`[calculator]  Memilih Tenor: ${value}`);

        const tenorButtons = this.page.locator('button').filter({ hasText: value });
        const count = await tenorButtons.count();

        for (let i = 0; i < count; i++) {
            const btn = tenorButtons.nth(i);
            const text = await btn.textContent().catch(() => '');
            if (text?.trim() === value) {
                await btn.click();
                console.log(`[calculator]  Tenor "${value}" diklik (kecocokan tombol persis ${i})`);
                await this.page.waitForTimeout(500);
                return;
            }
        }

        if (count > 0) {
            await tenorButtons.first().click();
            console.log(`[calculator]  Tenor "${value}" diklik (kecocokan sebagian pertama)`);
            await this.page.waitForTimeout(500);
            return;
        }

        const clicked = await this.page.evaluate((tenorValue: string) => {
            const allBtns = Array.from(document.querySelectorAll('button, [role="button"], label, a, div, span'));
            for (const el of allBtns) {
                const text = el.textContent?.trim() ?? '';
                if (text === tenorValue && text.length < 20) {
                    (el as HTMLElement).click();
                    return `clicked:${el.tagName}.${el.className}`;
                }
            }
            return 'not-found';
        }, value);

        console.log(`[calculator] Tenor strategy 3 → ${clicked}`);

        if (clicked === 'not-found') {
            console.warn(`[calculator]  Tenor "${value}" tidak ditemukan, mencoba tenor acak...`);
            await this.selectRandomTenor();
        }

        await this.page.waitForTimeout(500);
    }

    async selectRandomTenor(): Promise<void> {
        const tenorButtons = this.page.locator('button').filter({ hasText: /hari/i });
        const count = await tenorButtons.count();

        if (count > 0) {
            const randomIdx = Math.floor(Math.random() * count);
            const btn = tenorButtons.nth(randomIdx);
            const text = await btn.textContent().catch(() => 'unknown');
            await btn.click();
            console.log(`[calculator]  Tenor acak dipilih: ${text?.trim()}`);
        } else {
            console.warn('[calculator]  Tombol tenor tidak ditemukan');
        }

        await this.page.waitForTimeout(500);
    }

    private async selectFromUnitDropdown(placeholderText: string, fieldName: string, value: string): Promise<void> {
        console.log(`[calculator]  Memilih ${fieldName}: ${value}`);

        // Step 0: Scroll the unit area into view
        const unitAnchor = this.page.locator('text=/Add Unit/i').first();
        await unitAnchor.scrollIntoViewIfNeeded().catch(() => { });
        await this.uiHelper.sleep(500);

        let triggerClicked = false;

        const directId = `quickPay${fieldName}-input`;
        const directWrapper = `quickPay${fieldName}-wrapper`;

        const triggerSelectors = [
            `#${directId}`,
            `#${directWrapper}`,
            `[id*="${fieldName}" i][id*="-input" i]`,
            `[id*="${fieldName}" i][id*="-wrapper" i]`,
            `input[placeholder*="${fieldName}" i]`,
            `.form-group:has-text("${fieldName}") [class*="form-select"]`,
            `.form-group:has-text("${fieldName}") input`,
        ];

        for (const selector of triggerSelectors) {
            const trigger = this.page.locator(selector).first();
            if (await trigger.count() > 0) {
                await trigger.click({ force: true, timeout: 3000 }).catch(() => { });
                await this.uiHelper.sleep(1000);

                const isOpened = await this.page.locator('.dropdown.show, [class*="dropdown"][class*="show"]').isVisible({ timeout: 1000 }).catch(() => false);
                if (isOpened) {
                    console.log(`[calculator] Clicked ${fieldName} trigger via: ${selector}`);
                    triggerClicked = true;
                    break;
                }
            }
        }

        if (!triggerClicked) {
            console.log(`[calculator] Standard triggers failed for ${fieldName}, using aggressive evaluate...`);
            triggerClicked = await this.page.evaluate(({ field }) => {
                const findTrigger = (f: string) => {
                    const labels = Array.from(document.querySelectorAll('label, span, div, p'));
                    for (const label of labels) {
                        const text = label.textContent?.trim() || '';
                        if (new RegExp(`^${f}\\s*\\*?$`, 'i').test(text) && text.length < 25) {
                            const parent = label.closest('.form-group, .col-md-4, .col-sm-6') || label.parentElement;
                            return parent?.querySelector('input, [class*="select"], [id*="-input"]') as HTMLElement;
                        }
                    }
                    return null;
                };

                const trigger = findTrigger(field);
                if (trigger) {
                    trigger.scrollIntoView({ block: 'center' });
                    const simulateClick = (el: HTMLElement) => {
                        el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
                        el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
                        el.click();
                        el.dispatchEvent(new Event('input', { bubbles: true }));
                        el.dispatchEvent(new Event('change', { bubbles: true }));
                    };
                    simulateClick(trigger);
                    return true;
                }
                return false;
            }, { field: fieldName });
        }

        await this.uiHelper.sleep(1000);

        const openDropdown = this.page.locator('.dropdown.show, .dropdown-menu.show, [class*="dropdown"][class*="show"]').first();
        let clicked = false;

        const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, '');
        if (await openDropdown.isVisible({ timeout: 2000 }).catch(() => false)) {
            const options = openDropdown.locator('label, .form-select-custom-option, [class*="option"]');
            const count = await options.count();
            console.log(`[calculator] Ditemukan ${count} opsi di dropdown ${fieldName}`);

            for (let i = 0; i < count; i++) {
                const opt = options.nth(i);
                const text = (await opt.textContent().catch(() => ''))?.trim() ?? '';
                if (normalize(text) === normalize(value)) {
                    await opt.click({ force: true });
                    console.log(`[calculator] ✅ ${fieldName} → "${text}" terpilih`);
                    clicked = true;
                    break;
                }
            }
        }

        if (!clicked) {
            console.log(`[calculator] Playwright option click failed for ${fieldName}, trying evaluate fallback...`);
            clicked = await this.page.evaluate(({ val }) => {
                const openDd = document.querySelector('.dropdown.show, [class*="dropdown"][class*="show"]');
                if (!openDd) return false;
                const options = Array.from(openDd.querySelectorAll('label, div, span, .form-select-custom-option'));
                const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '');
                for (const opt of options) {
                    const text = opt.textContent?.trim() || '';
                    if (norm(text) === norm(val)) {
                        (opt as HTMLElement).click();
                        return true;
                    }
                }
                return false;
            }, { val: value });
        }

        if (!clicked) {
            console.warn(`[calculator]  Gagal memilih ${value} for ${fieldName}`);
        }

        // Step 4: Close safely
        await this.page.keyboard.press('Escape');
        await this.uiHelper.sleep(300);
    }

    async fillUnitDetails(data: {
        merk: string;
        model: string;
        year: string;
        varian: string;
        cc: string;
        transmission: string;
    }): Promise<void> {
        console.log('[calculator]  Mengisi detail unit...');
        console.log(`[calculator] Data: ${data.merk} | ${data.model} | ${data.year} | ${data.varian} | ${data.cc} | ${data.transmission}`);

        // Merek
        await this.selectFromUnitDropdown('Choose Merek', 'Merek', data.merk);
        await this.uiHelper.sleep(500);

        // Model (depends on Merek)
        await this.selectFromUnitDropdown('Choose Model', 'Model', data.model);
        await this.uiHelper.sleep(500);

        // Year (depends on Model)
        await this.selectFromUnitDropdown('Choose Year', 'Year', data.year);
        await this.uiHelper.sleep(500);

        // Varian (depends on Year)
        await this.selectFromUnitDropdown('Choose Varian', 'Varian', data.varian);
        await this.uiHelper.sleep(500);

        // CC (depends on Varian) — note: placeholder on page is "Choose C C" with space
        await this.selectFromUnitDropdown('Choose C C', 'CC', data.cc);
        await this.uiHelper.sleep(500);

        // Transmission
        await this.selectFromUnitDropdown('Choose Tra', 'Transmission', data.transmission);
        await this.uiHelper.sleep(1000);

        await this.scrollDownAfterAddUnit();
        console.log('[calculator]  Detail unit telah diisi');
    }

    async scrollDownAfterAddUnit(): Promise<void> {
        console.log('[calculator]  Scroll down setelah Add Unit…');
        await this.page.evaluate(() => {
            window.scrollBy({ top: Math.min(window.innerHeight * 0.85, 720), behavior: 'smooth' });
        });
        await this.uiHelper.sleep(900);
    }

    async scrollDownAfterUnitDocuments(): Promise<void> {
        console.log('[calculator]  Scroll down setelah Unit Documents…');
        await this.page.evaluate(() => {
            window.scrollBy({ top: Math.min(window.innerHeight, 680), behavior: 'smooth' });
        });
        await this.uiHelper.sleep(900);
    }

    async checkBPKB(): Promise<void> {
        console.log('[calculator]  Memeriksa BPKB...');

        const bpkbCheckbox = this.page.getByRole('checkbox', { name: 'BPKB' });
        if (await bpkbCheckbox.count() > 0) {
            const isChecked = await bpkbCheckbox.isChecked().catch(() => false);
            if (!isChecked) {
                await bpkbCheckbox.check({ force: true });
            }
            console.log('[calculator]  BPKB dicentang via role selector');
            return;
        }

        const bpkbLabel = this.page.locator('label').filter({ hasText: /^BPKB$/i }).first();
        if (await bpkbLabel.isVisible({ timeout: 1000 }).catch(() => false)) {
            await bpkbLabel.click();
            console.log('[calculator]  BPKB dicentang via label click');
            return;
        }

        const checked = await this.page.evaluate(() => {
            const labels = Array.from(document.querySelectorAll('label, span, div'));
            for (const label of labels) {
                if (label.textContent?.trim() === 'BPKB') {
                    const cb = label.querySelector('input[type="checkbox"]') as HTMLInputElement;
                    if (cb && !cb.checked) { cb.click(); return 'clicked-inner'; }
                    (label as HTMLElement).click();
                    return 'clicked-label';
                }
            }
            return 'not-found';
        });
        console.log(`[calculator] BPKB → ${checked}`);
    }

    async checkSTNK(): Promise<void> {
        console.log('[calculator]  Memeriksa STNK...');

        const stnkCheckbox = this.page.getByRole('checkbox', { name: 'STNK' });
        if (await stnkCheckbox.count() > 0) {
            const isChecked = await stnkCheckbox.isChecked().catch(() => false);
            if (!isChecked) {
                await stnkCheckbox.check({ force: true });
            }
            console.log('[calculator]  STNK dicentang via role selector');
            return;
        }

        const stnkLabel = this.page.locator('label').filter({ hasText: /^STNK$/i }).first();
        if (await stnkLabel.isVisible({ timeout: 1000 }).catch(() => false)) {
            await stnkLabel.click();
            console.log('[calculator]  STNK dicentang via label click');
            return;
        }

        const checked = await this.page.evaluate(() => {
            const labels = Array.from(document.querySelectorAll('label, span, div'));
            for (const label of labels) {
                if (label.textContent?.trim() === 'STNK') {
                    const cb = label.querySelector('input[type="checkbox"]') as HTMLInputElement;
                    if (cb && !cb.checked) { cb.click(); return 'clicked-inner'; }
                    (label as HTMLElement).click();
                    return 'clicked-label';
                }
            }
            return 'not-found';
        });
        console.log(`[calculator] STNK → ${checked}`);
    }

    async checkUnitDocuments(): Promise<void> {
        console.log('[calculator]  Memeriksa dokumen unit...');

        // Scroll to Unit Documents section
        const sectionHeader = this.page.locator('text=/Unit Document/i').first();
        if (await sectionHeader.count() > 0) {
            await sectionHeader.scrollIntoViewIfNeeded().catch(() => { });
            await this.page.waitForTimeout(300);
        }

        await this.checkBPKB();
        await this.page.waitForTimeout(300);
        await this.checkSTNK();
        console.log('[calculator]  Dokumen unit (BPKB & STNK) diperiksa');

        await this.scrollDownAfterUnitDocuments();

        await this.scrollToAddCustomer();
    }


    async scrollToAddCustomer(): Promise<void> {
        console.log('[calculator]  Menggulir ke bagian Add Customer...');

        let scrolled = false;
        const el = this.page.locator(SELECTORS.addCustomerBtn).first();
        if (await el.count() > 0) {
            await el.scrollIntoViewIfNeeded().catch(() => { });
            console.log(`[calculator]  Berhasil menggulir ke Add Customer via: ${SELECTORS.addCustomerBtn}`);
            scrolled = true;
            await this.page.waitForTimeout(500);
        }

        if (!scrolled) {
            await this.page.evaluate(() => {
                const allElements = Array.from(document.querySelectorAll('a, button, span, div, h3, h4, h5, label'));
                for (const el of allElements) {
                    const text = el.textContent?.trim().replace(/\s+/g, ' ') ?? '';
                    if (/add\s*customer|\+\s*customer/i.test(text) && text.length < 30) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        return;
                    }
                }
                window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
            });
            console.log('[calculator]  Berhasil menggulir (fallback)');
            await this.page.waitForTimeout(1000);
        }

        console.log('[calculator]  Bagian Add Customer seharusnya sudah terlihat');
    }

    async scrollToSubmissionSummary(): Promise<void> {
        console.log('[calculator]  Menggulir ke Submission Summary...');

        if (this.page.isClosed()) {
            console.warn('[calculator]  scrollToSubmissionSummary dilewati — halaman sudah ditutup');
            return;
        }

        try {
            const el = this.page.locator(SELECTORS.submissionSummary).first();
            if ((await el.count()) > 0) {
                await el.scrollIntoViewIfNeeded().catch(() => { });
                console.log(`[calculator]  Scrolled to Submission Summary via: ${SELECTORS.submissionSummary}`);
                await this.page.waitForTimeout(500);
                return;
            }
        } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : String(e);
            if (this.page.isClosed() || msg.includes('closed')) {
                console.warn('[calculator]  scrollToSubmissionSummary berhenti — konteks/browser tertutup');
                return;
            }
            throw e;
        }

        if (this.page.isClosed()) return;
        try {
            await this.page.evaluate(() => {
                window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
            });
            console.log('[calculator]  Menggulir ke paling bawah (fallback)');
            await this.page.waitForTimeout(500);
        } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : String(e);
            if (this.page.isClosed() || msg.includes('closed')) {
                console.warn('[calculator]  Fallback scroll gagal — halaman tertutup');
                return;
            }
            throw e;
        }
    }

    async clickCalculateButton(): Promise<void> {
        console.log('[calculator]  Mencari tombol Calculate...');

        await this.scrollToSubmissionSummary();
        if (this.page.isClosed()) {
            throw new Error('[calculator] clickCalculateButton: halaman tertutup setelah scroll ke Submission Summary.');
        }

        let clicked = false;
        const el = this.page.locator(SELECTORS.calculateBtn).first();
        if (await el.isVisible({ timeout: 3000 }).catch(() => false)) {
            await el.scrollIntoViewIfNeeded().catch(() => { });
            await this.page.waitForTimeout(300);
            await el.click();
            console.log(`[calculator]  Tombol Calculate diklik via: ${SELECTORS.calculateBtn}`);
            clicked = true;
        }

        if (!clicked) {
            console.log('[calculator]  Mencoba cara lain for klik Calculate...');
            clicked = await this.page.evaluate(() => {
                const buttons = Array.from(document.querySelectorAll('button, [role="button"]'));
                for (const btn of buttons) {
                    const text = btn.textContent?.trim().replace(/\s+/g, ' ') ?? '';
                    if (/calculate/i.test(text) && text.length < 30) {
                        (btn as HTMLElement).scrollIntoView({ block: 'center' });
                        (btn as HTMLElement).click();
                        return true;
                    }
                }
                return false;
            });
            if (clicked) {
                console.log('[calculator]  Tombol Calculate diklik (fallback)');
            } else {
                console.warn('[calculator]  Tombol Calculate tidak ditemukan');
            }
        }

        if (clicked) {
            console.log('[calculator]  Menunggu hasil kalkulasi...');
            await this.page.waitForTimeout(2000);
            await this.page.waitForLoadState('networkidle').catch(() => { });

            try {
                const leadsBtn = this.page
                    .locator(
                        'button:has-text("Leads"), button:has-text("Add Lead"), button:has-text("Add Leads"), button:has-text("+ Leads"), button:has-text("+Leads"), [class*="btn-loan-create-lead"]'
                    )
                    .first();
                await leadsBtn.waitFor({ state: 'visible', timeout: 10000 }).catch(() => { });

                const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '');
                const compact = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
                const matches = (text: string, wanted: string) => {
                    const t = text.trim();
                    const w = wanted.trim();
                    if (!t || !w) return false;
                    if (t === w) return true;
                    if (norm(t) === norm(w)) return true;
                    if (compact(t) === compact(w)) return true;
                    return false;
                };

                let attempts = 0;
                while (attempts < 20) {
                    const isDisabled = await leadsBtn.isDisabled().catch(() => true);
                    if (!isDisabled) {
                        console.log('[calculator]  Tombol Leads sudah aktif setelah kalkulasi');
                        break;
                    }
                    await this.page.waitForTimeout(1000);
                    attempts++;
                }
                if (attempts >= 20) {
                    console.warn('[calculator]  Tombol Leads masih nonaktif setelah 20 detik');
                }
            } catch (e) {
                console.warn('[calculator]  Tidak dapat memverifikasi status tombol Leads');
            }
        }

        console.log('[calculator]  Aksi Calculate selesai');
    }

    async clickLeadsButton(): Promise<void> {
        console.log('[calculator]  Mencari tombol Leads...');

        if (this.page.isClosed()) {
            throw new Error('[calculator] clickLeadsButton: halaman sudah ditutup sebelum klik Leads.');
        }

        await this.scrollToSubmissionSummary();
        if (this.page.isClosed()) {
            throw new Error('[calculator] clickLeadsButton: halaman tertutup setelah scroll ke Submission Summary.');
        }

        const leadsBtn = this.page
            .locator(
                'button:has-text("Leads"), button:has-text("Add Lead"), button:has-text("Add Leads"), button:has-text("+ Leads"), button:has-text("+Leads"), [class*="btn-loan-create-lead"]'
            )
            .first();
        if (await leadsBtn.count() > 0) {
            const isDisabled = await leadsBtn.isDisabled().catch(() => false);
            if (isDisabled) {
                console.warn('[calculator]  Tombol Leads masih NONAKTIF. Apakah Calculate sudah diklik?');
                console.log('[calculator]  Mencoba mengklik Calculate terlebih dahulu...');
                await this.clickCalculateButton();
            }
        }

        let clicked = false;
        const el = this.page.locator(SELECTORS.leadsBtn).first();
        if (await el.isVisible({ timeout: 3000 }).catch(() => false)) {
            const isDisabled = await el.isDisabled().catch(() => false);
            if (isDisabled) {
                console.log('[calculator]  Leads button visible but disabled, waiting...');
                await this.page.waitForTimeout(5000);
            }

            await el.scrollIntoViewIfNeeded().catch(() => { });
            await this.page.waitForTimeout(300);
            await el.click({ force: true });
            console.log(`[calculator]  Tombol Leads diklik via: ${SELECTORS.leadsBtn}`);
            clicked = true;
        }

        if (!clicked) {
            console.log('[calculator]  Locator Playwright gagal, mencoba evaluate...');
            clicked = await this.page.evaluate(() => {
                const candidates = Array.from(document.querySelectorAll('button, [role="button"]'));
                for (const el of candidates) {
                    const text = el.textContent?.trim().replace(/\s+/g, ' ') ?? '';
                    if (text.length < 2 || text.length > 40) continue;
                    if (/^add\s+leads?$/i.test(text) || /^leads?$/i.test(text) || /^create\s+lead$/i.test(text)) {
                        el.scrollIntoView({ block: 'center' });
                        (el as HTMLElement).click();
                        return true;
                    }
                }
                return false;
            });

            if (clicked) {
                console.log('[calculator]  Tombol Leads diklik via evaluate');
            } else {
                console.warn('[calculator]  Tidak dapat menemukan tombol Leads');
            }
        }

        await this.page.waitForTimeout(2000);
        await this.page.waitForLoadState('networkidle').catch(() => { });
        console.log('[calculator]  Leads button action completed');
    }

    async calculateThenAddLeads(): Promise<void> {
        console.log('[calculator]  Running Calculate → Leads (add lead)…');
        await this.clickCalculateButton();
        await this.clickLeadsButton();
        console.log('[calculator]  Calculate → Leads completed');
    }

    async fillCalculatorForm(data: {
        familyProduct: string;
        productName: string;
        vehicleType: string;
        branch: string;
        packageType: string;
        tenor: string;
    }): Promise<void> {
        console.log('[calculator]  Filling Calculator form...');
        await this.selectFamilyProduct(data.familyProduct);
        await this.uiHelper.sleep(800);
        await this.selectProductName(data.productName);
        await this.selectVehicleType(data.vehicleType);
        await this.selectBranch(data.branch);
        await this.selectPackageType(data.packageType);
        await this.selectTenor(data.tenor);
        console.log('[calculator]  Calculator form filled');
    }
}
