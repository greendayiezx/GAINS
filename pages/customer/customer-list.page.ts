import { type Page } from '@playwright/test';

export type LatestNikRowPreference = 'first' | 'last';
export class CustomerListPage {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    async getLatestCustomerNik(options?: {
        preferRow?: LatestNikRowPreference;
        preferNikMatching?: string;
    }): Promise<string> {
        const preferRow = options?.preferRow ?? 'first';
        const matchDigits = (options?.preferNikMatching ?? '').replace(/\D/g, '');

        console.log(
            `[customer-list] Opening Data Customer (preferRow=${preferRow}` +
            (matchDigits.length >= 10 ? `, match=…${matchDigits.slice(-6)}` : '') +
            ')…'
        );
        await this.page.goto('/customers/data', { timeout: 30_000 });
        await this.page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => { });
        await this.page.waitForTimeout(2500);

        const nik = await this.page.evaluate(
            ({ pref, match }: { pref: LatestNikRowPreference; match: string }) => {
                const norm = (s: string) => s.replace(/\D/g, '');

                const tryRow = (row: Element): string | null => {
                    if (row.querySelector('th')) return null;
                    const tds = row.querySelectorAll('td');
                    if (tds.length === 0) return null;
                    const text = row.textContent ?? '';
                    const compact = norm(text);
                    const m = compact.match(/(\d{16})/);
                    return m ? m[1] : null;
                };

                const walkRows = (rows: Element[]): string => {
                    const list = pref === 'last' ? [...rows].reverse() : rows;
                    for (const row of list) {
                        const n = tryRow(row);
                        if (n) return n;
                    }
                    return '';
                };

                const collectDataRows = (): Element[] => {
                    const tbody = document.querySelector('table tbody');
                    if (tbody) {
                        return Array.from(tbody.querySelectorAll('tr'));
                    }
                    return Array.from(document.querySelectorAll('tbody tr, [class*="data-row"], table tr'));
                };

                if (match.length >= 10) {
                    for (const row of collectDataRows()) {
                        const compact = norm(row.textContent ?? '');
                        if (!compact.includes(match)) continue;
                        const n = tryRow(row);
                        if (n) return n;
                    }
                }

                const tbody = document.querySelector('table tbody');
                if (tbody) {
                    const rows = Array.from(tbody.querySelectorAll('tr'));
                    const hit = walkRows(rows);
                    if (hit) return hit;
                }

                const looseRows = Array.from(document.querySelectorAll('tbody tr, [class*="data-row"], table tr'));
                const hit2 = walkRows(looseRows);
                if (hit2) return hit2;

                const bodyText = document.body?.innerText ?? '';
                const all = norm(bodyText).match(/\d{16}/g);
                return all && all.length > 0 ? (pref === 'last' ? all[all.length - 1] : all[0]) : '';
            },
            { pref: preferRow, match: matchDigits }
        );

        if (!nik || nik.length !== 16) {
            throw new Error(
                '[customer-list] Tidak menemukan NIK 16 digit di Data Customer. Pastikan ada minimal satu customer di tabel.'
            );
        }

        console.log(`[customer-list] NIK terambil dari daftar: ${nik}`);
        return nik;
    }

    async waitUntilNikListed(nik: string, options?: { timeoutMs?: number; pollMs?: number }): Promise<void> {
        const timeoutMs = options?.timeoutMs ?? 120_000;
        const pollMs = options?.pollMs ?? 3000;
        const digits = nik.replace(/\D/g, '');
        if (digits.length !== 16) {
            throw new Error(`[customer-list] waitUntilNikListed: perlu NIK 16 digit, dapat: "${nik}"`);
        }

        const deadline = Date.now() + timeoutMs;
        let attempt = 0;
        console.log(`[customer-list] Menunggu NIK ${digits} muncul di Data Customer (max ${timeoutMs / 1000}s)…`);

        while (Date.now() < deadline) {
            attempt++;
            await this.page.goto('/customers/data', { timeout: 30_000 });
            await this.page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => { });
            await this.page.waitForTimeout(1500);

            const found = await this.page.evaluate((d: string) => {
                const norm = (s: string) => s.replace(/\D/g, '');
                const body = norm(document.body?.innerText ?? '');
                if (body.includes(d)) return true;
                const rows = document.querySelectorAll('table tbody tr, tbody tr');
                for (const row of Array.from(rows)) {
                    if (norm(row.textContent ?? '').includes(d)) return true;
                }
                return false;
            }, digits);

            if (found) {
                console.log(`[customer-list] NIK terlihat di daftar (percobaan ${attempt})`);
                return;
            }

            console.log(`[customer-list] … belum ada di list, coba lagi (${attempt})`);
            await this.page.waitForTimeout(pollMs);
        }

        throw new Error(
            `[customer-list] Timeout: NIK ${digits} tidak muncul di Data Customer dalam ${timeoutMs / 1000}s.`
        );
    }
}
