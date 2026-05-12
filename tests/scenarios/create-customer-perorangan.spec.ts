import { test, expect } from '@playwright/test';
import {
    LoginPage,
    NavigationPage,
    CustomerFormStep1Page,
    CustomerFormStep2Page,
    CustomerFormStep3Page,
} from '../../pages';
import {
    LOGIN_CREDENTIALS,
    CUSTOMER_DATA,
    BANK_ACCOUNT_DATA,
    ADDRESS_DATA,
    DOCUMENT_FILES,
} from '../../fixtures/test-data';

test.describe('Create New Customer - Perorangan', () => {
    let loginPage: LoginPage;
    let navigationPage: NavigationPage;
    let step1Page: CustomerFormStep1Page;
    let step2Page: CustomerFormStep2Page;
    let step3Page: CustomerFormStep3Page;

    test.beforeEach(async ({ page }) => {
        loginPage = new LoginPage(page);
        navigationPage = new NavigationPage(page);
        step1Page = new CustomerFormStep1Page(page);
        step2Page = new CustomerFormStep2Page(page);
        step3Page = new CustomerFormStep3Page(page);
    });

    test('should create a new Perorangan customer successfully', async ({ page }) => {
        await test.step('Login to GAINS application', async () => {
            await loginPage.goto();
            await loginPage.login(
                LOGIN_CREDENTIALS.email,
                LOGIN_CREDENTIALS.password
            );
            await loginPage.verifyLoginSuccess();
        });
        await test.step('Navigate to Customer > + Customer', async () => {
            await navigationPage.navigateToCreateCustomer();
            await expect(page).toHaveURL(/\/customers/);
        });
        await test.step('Step 1: Fill Data Pelanggan (Perorangan)', async () => {
            const peroranganOption = page.locator(
                'text=/perorangan/i, [value="perorangan"], label:has-text("Perorangan")'
            ).first();
            if (await peroranganOption.isVisible({ timeout: 5000 }).catch(() => false)) {
                await peroranganOption.click();
                await page.waitForTimeout(500);
            }

            await step1Page.fillPersonalData({
                noKtp: CUSTOMER_DATA.noKtp,
                customerName: CUSTOMER_DATA.customerName,
                phoneNumber: CUSTOMER_DATA.phoneNumber,
                email: CUSTOMER_DATA.email,
                placeOfBirth: CUSTOMER_DATA.placeOfBirth,
                dateOfBirth: CUSTOMER_DATA.dateOfBirth,
                gender: CUSTOMER_DATA.gender,
                education: CUSTOMER_DATA.education,
                work: CUSTOMER_DATA.work,
                sourceOfFunds: CUSTOMER_DATA.sourceOfFunds,
                monthlyIncome: CUSTOMER_DATA.monthlyIncome,
                maritalStatus: CUSTOMER_DATA.maritalStatus,
            });
        });

        await test.step('Step 1: Fill Data Rekening', async () => {
            await step1Page.fillBankAccountData({
                bankAccount: BANK_ACCOUNT_DATA.bankAccount,
                accountName: BANK_ACCOUNT_DATA.accountName,
                accountNumber: BANK_ACCOUNT_DATA.accountNumber,
                bankBranch: BANK_ACCOUNT_DATA.bankBranch,
            });

            // Proceed to Step 2
            await step1Page.clickNext();
        });
        await test.step('Step 2: Fill Address Data with cascading dropdowns', async () => {
            await step2Page.fillAddressData({
                province: ADDRESS_DATA.province,
                city: ADDRESS_DATA.city,
                district: ADDRESS_DATA.district,
                subdistrict: ADDRESS_DATA.subdistrict,
                postalCode: ADDRESS_DATA.postalCode,
                rt: ADDRESS_DATA.rt,
                rw: ADDRESS_DATA.rw,
                address: ADDRESS_DATA.address,
            });

            await step2Page.checkSameAsKtp();
            await step2Page.clickNext();
        });
        await test.step('Step 3: Upload Documents', async () => {
            await step3Page.uploadAllDocuments({
                ktp: DOCUMENT_FILES.ktp,
                npwp: DOCUMENT_FILES.npwp,
                bukuTabungan: DOCUMENT_FILES.bukuTabungan,
                suratPernyataan: DOCUMENT_FILES.suratPernyataan,
            });
        });
        await test.step('Submit and verify customer creation', async () => {
            await step3Page.clickSubmit();
            await step3Page.confirmCreation();
            await step3Page.verifyCustomerCreated();
        });
    });
});
