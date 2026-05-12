import { test } from '@playwright/test';
import path from 'path';
import fs from 'fs';

test.skip('DEBUG: Capture create customer form HTML', async ({ page }) => {
    // ── Login ──
    await page.goto('/login', { timeout: 60_000 });
    await page.waitForLoadState('networkidle');
    await page.getByPlaceholder('Email').fill('yulianti.simatupang@autopedia.id');
    await page.getByPlaceholder('Password').fill('P@ssw0rd123');
    console.log('  PAUSED: Solve reCAPTCHA then click Resume.');
    await page.pause();
    await page.getByRole('button', { name: /login/i }).click();
    await page.waitForURL((url: URL) => !url.pathname.includes('login'), { timeout: 60_000 });
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // ── Navigate to create customer ──
    await page.goto('/customers/data');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Click + Customer button
    const found = await page.evaluate(() => {
        const allElements = document.querySelectorAll('a, button, span, div');
        for (const el of allElements) {
            const text = el.textContent?.trim().replace(/\s+/g, ' ') ?? '';
            if (text === '+ Customer' || text.includes('+ Customer')) {
                (el as HTMLElement).click();
                return true;
            }
        }
        return false;
    });

    if (!found) {
        console.log(' + Customer button not found, pausing...');
        await page.pause();
        return;
    }

    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    console.log(' Create Customer URL:', page.url());

    // Screenshot create form
    await page.screenshot({ path: path.resolve('debug-create-form.png'), fullPage: true });
    console.log(' Screenshot: debug-create-form.png');

    // Dump ALL input fields on create form
    const inputs = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('input, select, textarea')).map((el, i) => ({
            index: i,
            tag: el.tagName,
            type: (el as HTMLInputElement).type,
            placeholder: (el as HTMLInputElement).placeholder,
            name: (el as HTMLInputElement).name,
            id: el.id,
            classes: el.className,
            labelText: (() => {
                // Try to find associated label
                const id = el.id;
                if (id) {
                    const label = document.querySelector(`label[for="${id}"]`);
                    if (label) return label.textContent?.trim();
                }
                // Check parent for label
                const parent = el.closest('.form-group, .col, .mb-3, div');
                if (parent) {
                    const label = parent.querySelector('label');
                    if (label) return label.textContent?.trim();
                }
                return '';
            })(),
        }));
    });

    console.log('\n ALL FORM INPUTS:');
    inputs.forEach(inp => {
        console.log(`  [${inp.index}] <${inp.tag}> type="${inp.type}" placeholder="${inp.placeholder}" name="${inp.name}" id="${inp.id}" label="${inp.labelText}"`);
    });

    // Dump body HTML of the create form
    const html = await page.evaluate(() => document.body.innerHTML.substring(0, 20000));
    fs.writeFileSync(path.resolve('debug-create-form.html'), html, 'utf-8');
    console.log(' HTML saved: debug-create-form.html');

    await page.pause();
});
