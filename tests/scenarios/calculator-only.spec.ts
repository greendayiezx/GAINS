import { test, expect } from '@playwright/test';
import {
    LoginPage,
    NavigationPage,
    CalculatorPage,
    CalculatorAddCustomerPage,
    CustomerListPage,
} from '../../pages';
import {
    LOGIN_CREDENTIALS,
    CALCULATOR_DATA,
    UNIT_DATA,
} from '../../fixtures/test-data';

test.describe('Calculator Only - Fill Calculator Form and Unit Details', () => {
    let loginPage: LoginPage;
    let navigationPage: NavigationPage;
    let calculatorPage: CalculatorPage;
    let addCustomerPage: CalculatorAddCustomerPage;
    let customerListPage: CustomerListPage;

    test.beforeEach(async ({ page }) => {
        loginPage = new LoginPage(page);
        navigationPage = new NavigationPage(page);
        calculatorPage = new CalculatorPage(page);
        addCustomerPage = new CalculatorAddCustomerPage(page);
        customerListPage = new CustomerListPage(page);
    });

    test('should fill calculator form with unit details', async ({ page }) => {

        await test.step('Login to GAINS application', async () => {
            await loginPage.goto();
            await loginPage.login(
                LOGIN_CREDENTIALS.email,
                LOGIN_CREDENTIALS.password
            );
            await loginPage.verifyLoginSuccess();
        });

        const latestNik = await test.step('Ambil NIK terbaru dari menu Data Customer', async () => {
            const nik = await customerListPage.getLatestCustomerNik();
            console.log(`[calculator-only]  NIK dari daftar customer: ${nik}`);
            return nik;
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

        await test.step('Fill Unit Details (Merek, Model, Year, Varian, CC, Transmission)', async () => {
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

        await test.step('Add Customer di Calculator (NIK dari Data Customer)', async () => {
            await addCustomerPage.addCustomerByNIK(latestNik);
            console.log(`[calculator]  Add Customer memakai NIK: ${latestNik}`);
        });

        await test.step('Calculate then Add Leads (setelah semua field terisi)', async () => {
            await calculatorPage.calculateThenAddLeads();
            console.log('[calculator]  Proses Calculate +  Leads selesai');
        });

        await page.screenshot({ path: 'test-results/calculator-only-complete.png' });
        console.log('\n Skenario Calculator-only berhasil diselesaikan!\n');
    });
});
