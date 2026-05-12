import { test } from '@playwright/test';
import { LoginPage } from '../pages';
import { LOGIN_CREDENTIALS } from '../fixtures/test-data';

test('Debug: find Leads URL from sidebar', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await loginPage.goto();
    await loginPage.login(LOGIN_CREDENTIALS.email, LOGIN_CREDENTIALS.password);
    await loginPage.verifyLoginSuccess();

    await page.waitForTimeout(3000);

    // Dump all sidebar links
    const sidebarInfo = await page.evaluate(() => {
        const results: string[] = [];

        // All anchor tags
        const links = Array.from(document.querySelectorAll('a'));
        for (const link of links) {
            const text = link.textContent?.trim().replace(/\s+/g, ' ') ?? '';
            const href = link.getAttribute('href') ?? '';
            if (text.length > 0 && text.length < 50) {
                results.push(`[a] text="${text}" href="${href}" visible=${link.offsetParent !== null}`);
            }
        }

        // All sidebar-specific elements
        const sidebarEls = Array.from(document.querySelectorAll('.sidebar a, .sidebar span, nav a, [class*="sidebar"] a, [class*="nav"] a'));
        for (const el of sidebarEls) {
            const text = el.textContent?.trim().replace(/\s+/g, ' ') ?? '';
            const href = (el as HTMLAnchorElement).getAttribute('href') ?? '';
            if (text.length > 0 && text.length < 50) {
                results.push(`[sidebar] text="${text}" href="${href}"`);
            }
        }

        return results;
    });

    console.log('\n=== SIDEBAR LINKS ===');
    // Filter for leads-related links
    const leadsLinks = sidebarInfo.filter(s => /lead/i.test(s));
    console.log('\n--- Leads-related links ---');
    for (const link of leadsLinks) {
        console.log(link);
    }

    // Also print all links with href
    console.log('\n--- All links with href ---');
    const allWithHref = sidebarInfo.filter(s => s.includes('href="') && !s.includes('href=""'));
    for (const link of allWithHref) {
        console.log(link);
    }

    // Try clicking the Leads sidebar item and capture the resulting URL
    console.log('\n--- Trying to click Leads in sidebar ---');
    const clickResult = await page.evaluate(() => {
        const allEls = Array.from(document.querySelectorAll('a, span, div, li'));
        for (const el of allEls) {
            const text = el.textContent?.trim() ?? '';
            if (text === 'Leads' && el.tagName === 'A') {
                const href = (el as HTMLAnchorElement).getAttribute('href') ?? '';
                (el as HTMLElement).click();
                return `clicked <a> href="${href}"`;
            }
        }
        // Try clicking Leads text from spans (sidebar labels)
        for (const el of allEls) {
            const text = el.textContent?.trim() ?? '';
            if (text === 'Leads' && text.length < 10) {
                (el as HTMLElement).click();
                return `clicked ${el.tagName} text="${text}"`;
            }
        }
        return 'not-found';
    });

    console.log(`Click result: ${clickResult}`);
    await page.waitForTimeout(3000);
    await page.waitForLoadState('networkidle').catch(() => {});
    console.log(`URL after clicking Leads: ${page.url()}`);

    await page.screenshot({ path: 'test-results/debug-leads-page.png' });
});
