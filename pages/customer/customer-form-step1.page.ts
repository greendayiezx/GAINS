import { type Page, type Locator } from '@playwright/test';
import { UIHelper } from '../../utils/ui-helper';

export class CustomerFormStep1Page {
    readonly page: Page;
    private uiHelper: UIHelper;

    constructor(page: Page) {
        this.page = page;
        this.uiHelper = new UIHelper(page);
    }

    private async findInputByLabel(labelPattern: RegExp): Promise<Locator> {
        const byLabel = this.page.getByLabel(labelPattern);
        if (await byLabel.first().isVisible({ timeout: 2000 }).catch(() => false)) {
            return byLabel.first();
        }

        const labels = this.page.locator('label').filter({ hasText: labelPattern });
        const count = await labels.count();
        for (let i = 0; i < count; i++) {
            const label = labels.nth(i);
            for (const ancestor of ['..', '../..', '../../..']) {
                const container = label.locator(ancestor);
                const input = container.locator(
                    'input[type="text"], input[type="email"], input[type="tel"], input:not([type="hidden"]):not([type="file"]):not([type="checkbox"]):not([type="radio"]):not([type="date"])'
                ).first();
                if (await input.isVisible({ timeout: 1000 }).catch(() => false)) {
                    return input;
                }
            }
        }

        return this.page.getByPlaceholder(labelPattern).first();
    }

    private async fillByLabel(labelPattern: RegExp, value: string): Promise<void> {
        const input = await this.findInputByLabel(labelPattern);
        await input.clear();
        await input.fill(value);
    }



    async fillNoKtp(noKtp: string): Promise<void> {
        let input = this.page.locator('#newKtpNik, [name="ktpNik"], [name="noKtp"]').first();
        if (!(await input.isVisible({ timeout: 2000 }).catch(() => false))) {
            input = await this.findInputByLabel(/no\.?\s*ktp|nik|nomor\s*ktp|16\s*digit/i);
        }
        await input.clear();
        await input.fill(noKtp);
        await input.press('Enter');

        try {
            const loading = this.page.locator('div, span, p').filter({ hasText: /Loading/i }).first();
            if (await loading.isVisible({ timeout: 1000 })) {
                await loading.waitFor({ state: 'hidden', timeout: 10000 });
                console.log('[step1] KTP Loading finished');
            }
        } catch (e) { }
        await this.page.locator('text=/detected|exists|data|pelanggan/i').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => { });
    }

    async fillCustomerName(name: string): Promise<void> {
        await this.fillByLabel(/nama\s*(customer|pelanggan|lengkap)|customer\s*name|full\s*name/i, name);
    }

    async fillPhoneNumber(phone: string): Promise<void> {
        await this.fillByLabel(/no\.?\s*hp|nomor\s*hp|phone|telepon|handphone|mobile/i, phone);
    }

    async fillEmail(email: string): Promise<void> {
        const emailInputs = this.page.locator('input[type="email"], input[name*="email"], input[id*="email"]');
        const count = await emailInputs.count();
        for (let i = 0; i < count; i++) {
            const el = emailInputs.nth(i);
            if (await el.isVisible({ timeout: 1000 }).catch(() => false)) {
                await el.clear();
                await el.fill(email);
                return;
            }
        }
        await this.fillByLabel(/email/i, email);
    }

    async selectPlaceOfBirth(place: string): Promise<void> {
        await this.uiHelper.selectCustomDropdown(/tempat\s*lahir|place\s*of\s*birth/i, place);
    }

    async fillDateOfBirth(date: string): Promise<void> {
        let input: Locator = this.page.locator('#newBirthDate, [name="birthDate"]').first();
        if (!(await input.isVisible({ timeout: 2000 }).catch(() => false))) {
            input = this.page.locator('input[type="date"]').first();
        }
        await input.fill(date);
    }

    async selectGender(gender: string): Promise<void> {
        await this.uiHelper.selectCustomDropdown(/jenis\s*kelamin|gender/i, gender);
    }

    async selectEducation(education: string): Promise<void> {
        await this.uiHelper.selectCustomDropdown(/pendidikan|education/i, education);
    }

    async selectWork(work: string): Promise<void> {
        await this.uiHelper.selectCustomDropdown(/pekerjaan|occupation|work|job/i, work);
    }

    async fillOthersWork(workDesciption: string): Promise<void> {
        await this.fillByLabel(/others\s*work/i, workDesciption);
    }

    async selectSourceOfFunds(source: string): Promise<void> {
        await this.uiHelper.selectCustomDropdown(/sumber\s*dana|source\s*of\s*funds/i, source);
    }

    async selectMonthlyIncome(income: string): Promise<void> {
        await this.uiHelper.selectCustomDropdown(/penghasilan|monthly\s*income|income/i, income);
    }

    async selectMaritalStatus(status: string): Promise<void> {
        await this.uiHelper.selectCustomDropdown(/status\s*pernikahan|marital\s*status|perkawinan/i, status);
    }

    async selectBankAccount(bank: string): Promise<void> {
        await this.uiHelper.selectCustomDropdown(/bank/i, bank);
    }

    async fillAccountName(name: string): Promise<void> {
        await this.fillByLabel(/nama\s*pemilik|nama\s*rekening|atas\s*nama|account\s*name/i, name);
    }

    async fillAccountNumber(number: string): Promise<void> {
        await this.fillByLabel(/no\.?\s*rekening|nomor\s*rekening|account\s*number/i, number);
    }

    async fillBankBranch(branch: string): Promise<void> {
        const input = this.page.locator('input[placeholder*="KCP"], input[placeholder*="Kemang"]').first();
        await input.fill(branch, { force: true });
        await input.press('Tab');
    }

    async fillPersonalData(data: {
        noKtp: string;
        customerName: string;
        phoneNumber: string;
        email: string;
        placeOfBirth: string;
        dateOfBirth: string;
        gender: string;
        education: string;
        work: string;
        sourceOfFunds: string;
        monthlyIncome: string;
        maritalStatus: string;
        othersWork?: string;
    }): Promise<void> {
        await this.fillNoKtp(data.noKtp);
        await this.fillCustomerName(data.customerName);
        await this.fillPhoneNumber(data.phoneNumber);
        await this.fillEmail(data.email);
        await this.selectPlaceOfBirth(data.placeOfBirth);
        await this.fillDateOfBirth(data.dateOfBirth);
        await this.selectGender(data.gender);
        await this.selectEducation(data.education);
        await this.selectWork(data.work);
        if (data.work.toLowerCase() === 'others') {
            await this.fillOthersWork(data.othersWork || 'Freelance tester');
        }
        await this.selectSourceOfFunds(data.sourceOfFunds);
        await this.selectMonthlyIncome(data.monthlyIncome);
        await this.selectMaritalStatus(data.maritalStatus);
    }

    async fillBankAccountData(data: {
        bankAccount: string;
        accountName: string;
        accountNumber: string;
        bankBranch?: string;
    }): Promise<void> {
        await this.selectBankAccount(data.bankAccount);
        await this.fillAccountName(data.accountName);
        await this.fillAccountNumber(data.accountNumber);
        if (data.bankBranch) {
            await this.fillBankBranch(data.bankBranch);
        }
    }

    async clickNext(): Promise<void> {
        const nextButton = this.page.getByRole('button', { name: /next|selanjutnya|lanjut/i }).first();
        await nextButton.evaluate(node => {
            node.scrollIntoView({ block: 'center' });
            (node as HTMLElement).click();
        });
        try {
            await this.page.waitForFunction(() => {
                const step1Indicator = document.querySelector('.step-active, .active, [class*="current"]') as HTMLElement | null;
                const text = step1Indicator?.textContent?.toLowerCase() || '';

                const isStep2 = text.includes('2') || text.includes('address') || text.includes('showroom');
                if (isStep2) return true;

                const province = document.querySelector('input[placeholder*="Province"], [placeholder*="Provinsi"]') as HTMLInputElement | null;
                if (province) return true;

                const nextBtn = document.querySelector('button:has-text("Next"), button:has-text("Selanjutnya")') as HTMLButtonElement | null;
                if (!nextBtn) return true;
                if (window.location.href.includes('step=2')) return true;

                return false;
            }, { timeout: 15_000 });
        } catch (e) {
            console.warn(`[step1]  clickNext navigation check timed out. Checking for errors...`);
            const errorEls = this.page.locator('.text-danger, .invalid-feedback, [class*="error"], .swal2-html-container');
            const errors = await errorEls.allInnerTexts();
            const filtered = errors.map(t => t.trim()).filter(Boolean);
            if (filtered.length > 0) {
                throw new Error(`Step 1 validation failed: ${filtered.join(' | ')}`);
            }
            console.log(`[step1]  No explicit errors found after timeout. Proceeding tentatively. URL: ${this.page.url()}`);
        }

        await this.page.waitForLoadState('networkidle');
        // Wait explicitly for Step 2 address tab content to be present
        await this.page.waitForFunction(
            () => {
                const province = document.querySelector('input[placeholder*="Province"], input[placeholder*="Provinsi"]') as HTMLInputElement | null;
                const tab = document.querySelector('[class*="tab"][class*="active"], .nav-link.active') as HTMLElement | null;
                const tabText = tab?.textContent?.toLowerCase() || '';
                return province !== null || tabText.includes('address') || tabText.includes('showroom');
            },
            { timeout: 20_000 }
        ).catch(() => console.warn('[step1]  Step 2 content not detected after 20s'));
        await this.page.waitForTimeout(500);
    }
}
