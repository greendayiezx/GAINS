import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/customer/login.page';
import { NavigationPage } from '../pages/customer/navigation.page';
import { LOGIN_CREDENTIALS } from '../fixtures/test-data';
import * as fs from 'fs';

test('dump dropdown options', async ({ page }) => {
    test.setTimeout(60000);
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(LOGIN_CREDENTIALS.email, LOGIN_CREDENTIALS.password);

    const navigationPage = new NavigationPage(page);
    await navigationPage.navigateToCreateCustomer();

    const dumpOptions = async (labelRegex: RegExp) => {
        console.log(`\n--- Options for ${labelRegex.source} ---`);
        await page.evaluate((pattern) => {
            const regex = new RegExp(pattern, 'i');
            const allEls = Array.from(document.querySelectorAll('div, span, label, p'));
            const matchingEls = allEls.filter(el => {
                const text = el.textContent?.trim() || '';
                if (text.length > 50) return false;
                if (el.children.length > 2) return false;
                return regex.test(text);
            });
            const label = matchingEls[matchingEls.length - 1];
            if (!label) return;
            let el: Element | null = label;
            for (let i = 0; i < 6; i++) {
                el = el?.parentElement ?? null;
                if (!el) break;
                const trigger = el.querySelector('[class*="form-select"]:not(label), [class*="select-custom"]:not(label), input[placeholder*="Choose"], input[placeholder*="Pilih"], [class*="dropdown-toggle"], [data-toggle="dropdown"]') as HTMLElement | null;
                if (trigger && trigger !== label) {
                    trigger.click();
                    return;
                }
            }
        }, labelRegex.source);

        await page.waitForTimeout(1000);

        const optionsText = await page.evaluate(() => {
            const selectors = ['.form-select-custom-option', '[class*="custom-option"]', '[class*="select__option"]', 'li[class*="option"]', '.dropdown-menu div', '.dropdown-menu span', '.dropdown-item', 'div[role="option"]', 'li[role="option"]'];
            const found: string[] = [];
            for (const sel of selectors) {
                const els = document.querySelectorAll(sel);
                els.forEach(el => {
                    const style = window.getComputedStyle(el);
                    if (style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0') {
                        const txt = el.textContent?.trim();
                        if (txt) found.push(txt);
                    }
                });
            }
            return Array.from(new Set(found));
        });
        const result = { label: labelRegex.source, options: optionsText };
        fs.appendFileSync('dump-results.json', JSON.stringify(result, null, 2) + ',\n');

        await page.mouse.click(0, 0);
        await page.waitForTimeout(500);
    };

    fs.writeFileSync('dump-results.json', '[\n');
    await dumpOptions(/pendidikan|education/i);
    await dumpOptions(/pekerjaan|occupation|work/i);
    await dumpOptions(/sumber\s*dana|source\s*of\s*funds/i);
    await dumpOptions(/penghasilan|monthly\s*income/i);
    await dumpOptions(/status\s*pernikahan|marital\s*status/i);
    fs.appendFileSync('dump-results.json', '{}\n]\n');
});
