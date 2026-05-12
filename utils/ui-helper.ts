import { type Page } from '@playwright/test';

export class UIHelper {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    async sleep(ms: number): Promise<void> {
        if (this.page.isClosed()) {
            throw new Error(
                'Automation stopped: browser page was closed. ' +
                'If you did not close the window, the app may have crashed or navigated away.'
            );
        }
        await this.page.waitForTimeout(ms);
    }

    async pickRadio(optionText: string): Promise<void> {
        try {
            console.log(`[ui-helper]  Menunggu radio button muncul (timeout 10s)...`);
            await this.page.getByRole('radio').first().waitFor({ state: 'visible', timeout: 10_000 });
        } catch (e: any) {
            console.warn(`[ui-helper]  Radio button tidak muncul untuk "${optionText}". Error: ${e.message}`);

            const fallbackOpt = this.page.locator('div, span, li, label').filter({ hasText: new RegExp(`^${optionText}$`, 'i') }).first();
            if (await fallbackOpt.isVisible({ timeout: 2000 })) {
                console.log(`[ui-helper]  Menemukan opsi fallback (bukan radio) untuk: "${optionText}"`);
                await fallbackOpt.click();
                return;
            }

            const textMatch = this.page.locator(`text="${optionText}"`).first();
            if (await textMatch.isVisible({ timeout: 1000 })) {
                console.log(`[ui-helper]  Menemukan teks fallback untuk: "${optionText}"`);
                await textMatch.click();
                return;
            }
            throw new Error(`Opsi radio tidak muncul untuk: ${optionText}`);
        }

        const exactRadio = this.page.getByRole('radio', { name: optionText, exact: true });
        if (await exactRadio.count() > 0) {
            const firstRadio = exactRadio.first();
            await firstRadio.evaluate(node => node.scrollIntoView({ block: 'center' })).catch(() => {});
            await firstRadio.evaluate(node => (node as HTMLElement).click());
            console.log(`[ui-helper]  Berhasil mengklik radio (getByRole exact)`);
            return;
        }

        const allRadios = this.page.getByRole('radio', { includeHidden: false });
        const count = await allRadios.count();
        console.log(`[ui-helper]  Memeriksa ${count} radio yang terlihat...`);
        for (let i = 0; i < count; i++) {
            const r = allRadios.nth(i);
            const label = await r.evaluate(el => {
                const parent = el.parentElement;
                return parent?.textContent?.trim() || '';
            });

            if (label === optionText || label.toLowerCase().includes(optionText.toLowerCase())) {
                if (await r.isVisible()) {
                    await r.evaluate(node => node.scrollIntoView({ block: 'center' })).catch(() => {});
                    await r.evaluate(node => (node as HTMLElement).click());
                    console.log(`[ui-helper]  Berhasil mengklik radio berdasarkan kecocokan label: "${label}"`);
                    return;
                }
            }
        }

        const radio = this.page.getByRole('radio', { name: new RegExp(optionText, 'i') }).first();
        await radio.waitFor({ state: 'visible', timeout: 5000 });
        await radio.evaluate(node => node.scrollIntoView({ block: 'center' })).catch(() => {});
        await radio.evaluate(node => (node as HTMLElement).click());
        console.log(`[ui-helper]  Berhasil mengklik radio (regex fallback)`);
    }

    async selectCustomDropdown(labelPattern: RegExp, value: string): Promise<void> {
        for (let attempt = 1; attempt <= 3; attempt++) {
            await this.page.keyboard.press('Escape').catch(() => { });
            await this.sleep(400);

            const clickResult = await this.page.evaluate(({ pattern, val }) => {
                const labelPattern = new RegExp(pattern, 'i');
                const labels = Array.from(document.querySelectorAll('label, span, p, div'));
                const label = labels.find(el => labelPattern.test(el.textContent || '') && (el.textContent || '').length < 50);

                if (!label) return 'label-not-found';

                // Try to find trigger in parent containers
                let el: HTMLElement | null = label as HTMLElement;
                for (let i = 0; i < 5; i++) {
                    const parent = el?.parentElement;
                    if (!parent) break;
                    const trigger = parent.querySelector(
                        '[class*="form-select"]:not(label), ' +
                        '[class*="select-custom"]:not(label), ' +
                        'input[placeholder*="Choose"], ' +
                        'input[placeholder*="Pilih"], ' +
                        'input[placeholder*="Select"], ' +
                        '[class*="dropdown-toggle"], ' +
                        '[data-toggle="dropdown"], ' +
                        'div[role="combobox"]'
                    ) as HTMLElement | null;

                    if (trigger && trigger !== label) {
                        trigger.scrollIntoView({ block: 'center' });
                        trigger.click();
                        return `clicked-trigger-${trigger.tagName}`;
                    }
                    el = parent;
                }

                (label as HTMLElement).click();
                return 'clicked-label-fallback';
            }, { pattern: labelPattern.source, val: value });

            console.log(`[ui-helper] percobaan ${attempt}: trigger untuk "${labelPattern.source}" → ${clickResult}`);
            await this.sleep(1500); // Wait longer for dropdown animation

            const optClicked = await this.page.evaluate((optValue: string) => {
                const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();
                const compact = (s: string) => s.replace(/\s/g, '').toLowerCase();

                const selectors = [
                    'label.form-select-custom-option',
                    '[class*="form-select-custom-option"]',
                    '[class*="custom-option"]',
                    '[class*="select__option"]',
                    'li[class*="option"]',
                    '.dropdown-menu div',
                    '.dropdown-menu span',
                    '.dropdown-item',
                    'div[role="option"]',
                    'li[role="option"]'
                ];

                const simulateClick = (el: HTMLElement) => {
                    el.focus();
                    el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
                    el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
                    el.click();
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                };

                const matches = (text: string, wanted: string) => {
                    const t = text.trim();
                    const w = wanted.trim();
                    if (!t || !w) return false;
                    if (t === w) return true;
                    if (norm(t) === norm(w)) return true;
                    if (compact(t) === compact(w)) return true;
                    return false;
                };

                // Narrow search to active dropdowns if possible
                const activeDropdowns = Array.from(document.querySelectorAll('.dropdown.show, .dropdown-menu.show, [class*="show"], [class*="active"]'));
                
                for (const sel of selectors) {
                    const options = (activeDropdowns.length > 0) 
                        ? activeDropdowns.flatMap(d => Array.from(d.querySelectorAll(sel)))
                        : Array.from(document.querySelectorAll(sel));

                    for (const opt of options) {
                        const style = window.getComputedStyle(opt);
                        if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;

                        const text = opt.textContent?.trim() ?? '';
                        if (matches(text, optValue)) {
                            simulateClick(opt as HTMLElement);
                            return `clicked-exact:${text}`;
                        }
                    }
                }

                for (const sel of selectors) {
                    const options = (activeDropdowns.length > 0) 
                        ? activeDropdowns.flatMap(d => Array.from(d.querySelectorAll(sel)))
                        : Array.from(document.querySelectorAll(sel));

                    for (const opt of options) {
                        const style = window.getComputedStyle(opt);
                        if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;

                        const text = opt.textContent?.trim() ?? '';
                        if (text.includes(optValue) || text.toLowerCase().includes(optValue.toLowerCase())) {
                            simulateClick(opt as HTMLElement);
                            return `clicked-partial:${text}`;
                        }
                    }
                }

                const allElements = document.querySelectorAll('div, span, li, label, p');
                for (const el of Array.from(allElements)) {
                    if (el.children.length > 0) continue;
                    const style = window.getComputedStyle(el);
                    if (style.display === 'none' || style.visibility === 'hidden') continue;

                    const text = el.textContent?.trim() ?? '';
                    if (matches(text, optValue)) {
                        if (style.position === 'absolute' || style.position === 'fixed' || el.closest('[class*="menu"], [class*="drop"], [class*="list"], [class*="select"]')) {
                            simulateClick(el as HTMLElement);
                            return `clicked-fallback-exact:${text}`;
                        }
                    }
                }
                return 'not-found';
            }, value);

            if (optClicked !== 'not-found') {
                console.log(`[ui-helper] opsi "${value}" → ${optClicked}`);
                await this.sleep(500);
                return;
            }

            console.warn(` Opsi "${value}" tidak ditemukan pada percobaan ${attempt}. Mencoba lagi...`);
            await this.sleep(400);
        }
    }
}
