import { test, expect } from '@playwright/test';
import {
    LoginPage,
    NavigationPage,
    CustomerFormStep1Page,
    CustomerFormStep2Page,
    CustomerFormStep3Page,
    CalculatorPage,
    CalculatorAddUnitPage,
    CalculatorAddCustomerPage,
    CustomerListPage,
    LeadsPage,
    LeadDetailPage,
} from '../../pages';
import {
    LOGIN_CREDENTIALS,
    CUSTOMER_DATA,
    BANK_ACCOUNT_DATA,
    ADDRESS_DATA,
    DOCUMENT_FILES,
    CALCULATOR_DATA,
    UNIT_DATA,
    generateRandomKTP,
} from '../../fixtures/test-data';

test.describe('Calculator Scenario - Create Customer then Calculator then Leads', () => {
    let loginPage: LoginPage;
    let navigationPage: NavigationPage;
    let step1Page: CustomerFormStep1Page;
    let step2Page: CustomerFormStep2Page;
    let step3Page: CustomerFormStep3Page;
    let calculatorPage: CalculatorPage;
    let addUnitPage: CalculatorAddUnitPage;
    let addCustomerPage: CalculatorAddCustomerPage;
    let customerListPage: CustomerListPage;
    let leadsPage: LeadsPage;
    let leadDetailPage: LeadDetailPage;

    test.beforeEach(async ({ page }) => {
        loginPage = new LoginPage(page);
        navigationPage = new NavigationPage(page);
        step1Page = new CustomerFormStep1Page(page);
        step2Page = new CustomerFormStep2Page(page);
        step3Page = new CustomerFormStep3Page(page);
        calculatorPage = new CalculatorPage(page);
        addUnitPage = new CalculatorAddUnitPage(page);
        addCustomerPage = new CalculatorAddCustomerPage(page);
        customerListPage = new CustomerListPage(page);
        leadsPage = new LeadsPage(page);
        leadDetailPage = new LeadDetailPage(page);
    });

    test('should create customer, fill calculator, then view lead detail and update data', async ({ page }) => {
        test.setTimeout(240_000);
        const createdNik = generateRandomKTP();
        console.log(`[skenario] 🪪 NIK untuk run ini (buat customer + calculator): ${createdNik}`);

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
                noKtp: createdNik,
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

            await step1Page.clickNext();
        });

        await test.step('Step 2: Fill Address Data', async () => {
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
            console.log(`\n Customer berhasil dibuat dengan NIK: ${createdNik}\n`);
        });

        await test.step('Pastikan NIK terdaftar di Data Customer sebelum Calculator', async () => {
            await customerListPage.waitUntilNikListed(createdNik);
        });

        await test.step('Navigate to Calculator page', async () => {
            await navigationPage.navigateToCalculator();
            await expect(page).toHaveURL(/.*calculator/i);
            console.log('[calculator]  Berhasil masuk ke halaman Calculator');
        });

        await test.step('Fill Calculator Form (Family Product, Product Name, Vehicle Type, Branch, Package Type, Tenor)', async () => {
            console.log('[calculator]  Data Calculator:', JSON.stringify(CALCULATOR_DATA, null, 2));

            await calculatorPage.fillCalculatorForm({
                familyProduct: CALCULATOR_DATA.familyProduct,
                productName: CALCULATOR_DATA.productName,
                vehicleType: CALCULATOR_DATA.vehicleType,
                branch: CALCULATOR_DATA.branch,
                packageType: CALCULATOR_DATA.packageType,
                tenor: CALCULATOR_DATA.tenor,
            });
        });

        await test.step('Fill Unit Details (Merk, Model, Year, Varian, CC, Transmission)', async () => {
            await calculatorPage.fillUnitDetails({
                merk: UNIT_DATA.merk,
                model: UNIT_DATA.model,
                year: UNIT_DATA.year,
                varian: UNIT_DATA.varian,
                cc: UNIT_DATA.cc,
                transmission: UNIT_DATA.transmission,
            });
            console.log(`[calculator]  Unit: ${UNIT_DATA.merk} ${UNIT_DATA.model} ${UNIT_DATA.year}`);
        });

        await test.step('Check Unit Documents (BPKB & STNK)', async () => {
            await calculatorPage.checkUnitDocuments();
            console.log('[calculator]  BPKB & STNK berhasil dicentang');
        });

        await test.step('Input No KTP terbaru pada Calculator (Add Customer section)', async () => {
            await calculatorPage.fillLatestKtpOnCalculator(createdNik);
            console.log(`[calculator]  No KTP di Calculator: ${createdNik}`);
        });

        await test.step('Calculate lalu Leads', async () => {
            await calculatorPage.calculateThenAddLeads();
            console.log('[calculator]  Proses Calculate + 🎯 Leads selesai');
        });

        await page.screenshot({ path: 'test-results/calculator-scenario-complete.png' });
        console.log('\n Skenario Calculator berhasil diselesaikan!\n');

        await test.step('Navigate to Leads page', async () => {
            await navigationPage.navigateToLeads();
            await expect(page).toHaveURL(/.*leads/i);
            console.log('[leads]  Berhasil masuk ke halaman Leads');
        });

        await test.step('Click View Detail on the first lead (latest created)', async () => {
            await leadsPage.clickViewDetailFirstRow();
            console.log('[leads]  Berhasil membuka Detail Lead');
        });

        await test.step('Verify Lead Detail page and click Update Data', async () => {
            await leadDetailPage.verifyOnLeadDetailPage();
            const leadsId = await leadDetailPage.getLeadsId();
            console.log(`[leads]  Melihat Detail Lead — Leads ID: ${leadsId}`);

            await page.screenshot({ path: 'test-results/lead-detail-before-update.png' });

            await leadDetailPage.clickUpdateData();
            console.log('[leads]  Tombol Update Data berhasil diklik');
        });

        await test.step('Navigate to Data Pengajuan sub-menu', async () => {
            await navigationPage.navigateToDataPengajuan();
            await expect(page).toHaveURL(/.*pengajuan/i);
            console.log('[nav]  Berhasil tiba di Data Pengajuan');

            await page.screenshot({ path: 'test-results/data-pengajuan-page.png' });
        });

        // Final screenshot
        await page.screenshot({ path: 'test-results/full-scenario-complete.png' });
        console.log('\n Skenario lengkap (Customer → Calculator → Leads → Data Pengajuan) berhasil diselesaikan!\n');
    });
});
