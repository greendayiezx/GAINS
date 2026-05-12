import { test } from '@playwright/test';
import {
    LOGIN_CREDENTIALS,
    CUSTOMER_DATA,
    BANK_ACCOUNT_DATA,
    ADDRESS_DATA,
    DOCUMENT_FILES,
} from '../fixtures/test-data';

test('DEBUG: Inspect Step 3 upload DOM', async ({ page }) => {
    // ── Login ──
    await page.goto('https://gains-dev-v2.aslcode.dev/login');
    await page.getByLabel(/email/i).fill(LOGIN_CREDENTIALS.email);
    await page.getByLabel(/password/i).fill(LOGIN_CREDENTIALS.password);

    // Pause for reCAPTCHA if needed
    await page.pause();

    await page.getByRole('button', { name: /login|masuk/i }).click();
    await page.waitForURL('**/home', { timeout: 30_000 });

    // ── Go to Customer ──
    await page.goto('https://gains-dev-v2.aslcode.dev/customers/data');
    await page.waitForLoadState('networkidle');

    // ── Click + Customer ──
    await page.getByRole('button', { name: /\+ customer/i }).click();
    await page.waitForTimeout(1000);

    // ── Skip Step 1 - fill minimal required fields ──
    // ... (manual fill - just pause here)
    await page.pause(); // MANUALLY: fill Step 1 & 2 and advance to Step 3

    // ── Step 3 is now shown ──
    // Wait for upload area
    await page.locator('text=Drag and Drop Here').first().waitFor({ state: 'visible', timeout: 30_000 });

    // Dump DOM info
    const info = await page.evaluate(() => {
        const allFileInputs = document.querySelectorAll('input[type="file"]');
        const chooseBtns = document.querySelectorAll('button');
        const chooseFileBtns = Array.from(chooseBtns).filter(b => b.textContent?.includes('Choose File'));

        // Get innerHTML of first upload box
        const firstUploadArea = document.querySelector('[class*="upload"], [class*="document-upload"]');

        return {
            fileInputCount: allFileInputs.length,
            fileInputDetails: Array.from(allFileInputs).map((inp, i) => ({
                index: i,
                type: inp.type,
                name: inp.name,
                id: inp.id,
                class: inp.className,
                style: inp.getAttribute('style') ?? '',
                accept: inp.accept,
                parentClass: inp.parentElement?.className ?? '',
                grandparentClass: inp.parentElement?.parentElement?.className ?? '',
                visible: getComputedStyle(inp).display !== 'none' && getComputedStyle(inp).visibility !== 'hidden',
            })),
            chooseFileBtnCount: chooseFileBtns.length,
            firstUploadAreaClass: firstUploadArea?.className ?? 'not found',
            firstUploadAreaHTML: firstUploadArea?.innerHTML?.slice(0, 500) ?? 'not found',
            showOpenFilePickerExists: typeof window.showOpenFilePicker !== 'undefined',
        };
    });

    console.log('=== UPLOAD DOM DIAGNOSTIC ===');
    console.log(JSON.stringify(info, null, 2));
    console.log('=== END DIAGNOSTIC ===');

    // Take screenshot
    await page.screenshot({ path: 'debug-step3-upload.png' });

    // Pause so user can inspect
    await page.pause();
});
