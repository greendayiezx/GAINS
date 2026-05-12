import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/customer/login.page';
import { NavigationPage } from '../pages/customer/navigation.page';
import { CustomerFormStep1Page } from '../pages/customer/customer-form-step1.page';
import { testData } from '../fixtures/test-data';

/**
 * Debug test: Opens Step 1, fills it, moves to Step 2, then dumps province dropdown DOM.
 */
test('debug Step 2 province dropdown', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const navPage = new NavigationPage(page);
    const step1 = new CustomerFormStep1Page(page);

    await loginPage.goto();
    await loginPage.login(testData.login.email, testData.login.password);
    await loginPage.verifyLoginSuccess();

    await navPage.navigateToCreateCustomer();

    await step1.fillPersonalData(testData.customer);
    await step1.fillBankData(testData.bankAccount);
    await step1.clickNext();

    console.log('=== ON STEP 2 ===');
    console.log(`URL: ${page.url()}`);

    // Dump all visible inputs
    const inputs = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('input')).map(inp => ({
            placeholder: inp.placeholder,
            disabled: inp.disabled,
            type: inp.type,
            value: inp.value,
            className: inp.className
        }));
    });
    console.log('=== INPUTS ===');
    console.log(JSON.stringify(inputs, null, 2));

    // Click province input
    const provinceInput = page.locator('input[placeholder="Choose Province"]');
    await provinceInput.waitFor({ state: 'visible', timeout: 10_000 });
    console.log('=== Province input found, clicking... ===');
    await provinceInput.click({ force: true });
    await page.waitForTimeout(2000);

    // Dump all radios after click
    const radioInfo = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('input[type="radio"]')).map(r => {
            const parentText = r.parentElement?.textContent?.trim() || '';
            return { value: r.value, parentText, isVisible: (r as HTMLElement).offsetParent !== null };
        });
    });
    console.log('=== RADIOS AFTER PROVINCE CLICK ===');
    console.log(JSON.stringify(radioInfo, null, 2));

    // Dump all visible text in the dropdown area
    const dropdownOptions = await page.evaluate(() => {
        const options = Array.from(document.querySelectorAll('ul li, [role="option"], [role="listbox"] *'))
            .filter(el => (el as HTMLElement).offsetParent !== null)
            .map(el => el.textContent?.trim())
            .filter(t => t && t.length > 0);
        return options;
    });
    console.log('=== VISIBLE DROPDOWN OPTIONS (ul li / listbox) ===');
    console.log(JSON.stringify(dropdownOptions, null, 2));

    // Also take a screenshot
    await page.screenshot({ path: 'test-results/debug-step2-province-open.png', fullPage: false });
});
