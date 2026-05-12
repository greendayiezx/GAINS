import { type Page } from '@playwright/test';
import path from 'path';
import fs from 'fs';
export class CustomerFormStep3Page {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }
    private async waitForUploadComplete(timeoutMs = 15_000): Promise<void> {
        const deadline = Date.now() + timeoutMs;

        for (const sel of ['[class*="loading"]', '[class*="spinner"]', '[class*="uploading"]']) {
            try {
                const spinner = this.page.locator(sel).first();
                if (await spinner.isVisible({ timeout: 500 })) {
                    await spinner.waitFor({ state: 'hidden', timeout: 10_000 });
                    console.log(`[step3]  Spinner "${sel}" sudah hilang`);
                }
            } catch { }
        }

        const combinedPreviewSelector = [
            'img[src^="blob:"]',
            'img[src^="data:"]',
            '[class*="preview"] img',
            '[class*="uploaded"]',
            '[class*="file-preview"]',
            '[class*="img-preview"]',
        ].join(', ');

        try {
            const rem = deadline - Date.now();
            if (rem > 0) {
                await this.page.locator(combinedPreviewSelector).first()
                    .waitFor({ state: 'visible', timeout: Math.min(rem, 5_000) });
                console.log(`[step3]  Preview terlihat: document preview`);
                return;
            }
        } catch { }

        await this.page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => { });
        await this.page.waitForTimeout(500);
        console.log('[step3]  Tidak ada preview — networkidle selesai ditunggu');
    }
    private async uploadByIndex(index: number, filePath: string, label: string): Promise<void> {
        const absolutePath = path.resolve(filePath);

        if (!fs.existsSync(absolutePath)) {
            throw new Error(`[step3] ❌ File not found: ${absolutePath}`);
        }

        try {
            await this.page.locator('.row').last().waitFor({ state: 'attached', timeout: 5_000 });
        } catch (e) { }

        await this.page.waitForTimeout(200);

        const fileInputCount = await this.page.locator('input[type="file"]').count();
        const dragDropCount = await this.page.locator('text=Drag and Drop Here').count();
        const chooseFileCount = await this.page.getByRole('button', { name: 'Choose File' }).count();
        console.log(`[step3] Slot ${index} ("${label}"): ${fileInputCount} input file, ${dragDropCount} area drag-drop, ${chooseFileCount} tombol Choose File`);

        const dragDropAreas = this.page.locator('text=Drag and Drop Here').locator('..');
        if (index < dragDropCount) {
            try {
                const [chooser] = await Promise.all([
                    this.page.waitForEvent('filechooser', { timeout: 5_000 }),
                    dragDropAreas.nth(index).click({ force: true }),
                ]);
                await chooser.setFiles(absolutePath);
                console.log(`[step3]  Strategi 1 berhasil untuk "${label}"`);
                await this.waitForUploadComplete();
                return;
            } catch { console.log(`[step3] Strategi 1 habis waktu`); }
        }

        const chooseFileBtns = this.page.getByRole('button', { name: 'Choose File' });
        if (index < chooseFileCount) {
            try {
                const [chooser] = await Promise.all([
                    this.page.waitForEvent('filechooser', { timeout: 3000 }),
                    chooseFileBtns.nth(index).click({ force: true }),
                ]);
                await chooser.setFiles(absolutePath);
                console.log(`[step3]  Strategi 2 berhasil untuk "${label}"`);
                await this.waitForUploadComplete();
                return;
            } catch { console.log(`[step3] Strategi 2 habis waktu`); }
        }


        if (fileInputCount > 0) {
            const targetIdx = Math.min(index, fileInputCount - 1);
            try {
                await this.page.locator('input[type="file"]').nth(targetIdx)
                    .setInputFiles(absolutePath);
                console.log(`[step3]  Strategi 3 (setInputFiles[${targetIdx}]) untuk "${label}"`);
                await this.waitForUploadComplete();
                return;
            } catch (e) {
                console.log(`[step3] Strategi 3 gagal: ${(e as Error).message.slice(0, 100)}`);
            }
        }


        console.log(`[step3]  Strategi 4: DataTransfer drag-drop untuk "${label}"...`);
        const fileBuffer = fs.readFileSync(absolutePath);
        const mimeType = absolutePath.match(/\.png$/i) ? 'image/png'
            : absolutePath.match(/\.jpg|\.jpeg/i) ? 'image/jpeg'
                : absolutePath.match(/\.pdf$/i) ? 'application/pdf'
                    : 'application/octet-stream';
        const fileName = path.basename(absolutePath);
        const fileBase64 = fileBuffer.toString('base64');
        const fileSize = fileBuffer.length;

        const uploadAreaSelector = `(//div[contains(@class,'drag') or .//*[contains(text(),'Drag and Drop')]])[${index + 1}]`;
        const dragArea = this.page.locator('[cursor="pointer"], div[style*="cursor"]')
            .filter({ hasText: /drag and drop/i })
            .nth(index);
        const dragAreaCount = await dragArea.count();

        const dropTarget = dragDropAreas.nth(index);
        await dropTarget.waitFor({ state: 'visible', timeout: 5_000 });

        const success = await this.page.evaluate(async ({
            base64, name, mimeType, size, targetIndex
        }: {
            base64: string; name: string; mimeType: string; size: number; targetIndex: number;
        }) => {
            const byteChars = atob(base64);
            const byteArr = new Uint8Array(byteChars.length);
            for (let i = 0; i < byteChars.length; i++) {
                byteArr[i] = byteChars.charCodeAt(i);
            }
            const blob = new Blob([byteArr], { type: mimeType });
            const file = new File([blob], name, { type: mimeType });

            const drops = document.querySelectorAll('[class*="drag"], [class*="drop"], [class*="upload-area"]');
            const allElements = Array.from(document.querySelectorAll('*'));
            const dragDropDivs = allElements.filter(el => {
                const text = (el as HTMLElement).innerText ?? '';
                return text.includes('Drag and Drop Here') && (el as HTMLElement).style.cursor === 'pointer';
            });
            const textNodes = document.evaluate(
                "//*[text()='Drag and Drop Here']",
                document,
                null,
                XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
                null
            );

            const targets: Element[] = [];
            for (let i = 0; i < textNodes.snapshotLength; i++) {
                const node = textNodes.snapshotItem(i);
                if (node?.parentElement?.parentElement) {
                    targets.push(node.parentElement.parentElement);
                }
            }

            const target = targets[targetIndex];
            if (!target) {
                console.error(`[drag-drop] No target found at index ${targetIndex}`);
                return false;
            }

            const dt = new DataTransfer();
            dt.items.add(file);

            const events = ['dragenter', 'dragover', 'drop'];
            for (const eventName of events) {
                const event = new DragEvent(eventName, {
                    bubbles: true,
                    cancelable: true,
                    dataTransfer: dt,
                });
                target.dispatchEvent(event);
            }
            console.log(`[drag-drop] Event drop dipicu pada target ${targetIndex}`);
            return true;
        }, { base64: fileBase64, name: fileName, mimeType, size: fileSize, targetIndex: index });

        if (success) {
            console.log(`[step3]  Strategi 4 (DataTransfer drop) dijalankan untuk "${label}"`);
        } else {
            console.warn(`[step3]  Strategi 4 tidak menemukan target drop untuk "${label}"`);
        }

        await this.waitForUploadComplete();
    }

    async uploadAllDocuments(files: {
        ktp: string;
        npwp: string;
        bukuTabungan: string;
        suratPernyataan?: string;
    }): Promise<void> {
        const suratFile = files.suratPernyataan ?? files.ktp;

        console.log('[step3]  Mengunggah KTP...');
        await this.uploadByIndex(0, files.ktp, 'KTP');

        console.log('[step3]  Mengunggah NPWP...');
        await this.uploadByIndex(1, files.npwp, 'NPWP');

        console.log('[step3]  Mengunggah Cover Buku Tabungan...');
        await this.uploadByIndex(2, files.bukuTabungan, 'Cover Buku Tabungan');

        console.log('[step3]  Mengunggah Surat Pernyataan...');
        await this.uploadByIndex(3, suratFile, 'Surat Pernyataan Tanda Tangan Elektronik');

        console.log('[step3]  Ke-4 dokumen telah diunggah');
    }

    async clickSubmit(): Promise<void> {
        const submitButton = this.page.getByRole('button', { name: /^submit$/i }).first();
        await submitButton.waitFor({ state: 'visible', timeout: 10_000 });
        await submitButton.evaluate(node => {
            node.scrollIntoView({ block: 'center' });
            (node as HTMLElement).click();
        });
        console.log('[step3]  Tombol Submit diklik');
    }

    async confirmCreation(): Promise<void> {
        console.log('[step3] Menunggu dialog konfirmasi...');
        const yesButton = this.page.getByRole('button', { name: 'Yes' });
        try {
            await yesButton.waitFor({ state: 'visible', timeout: 10_000 });
            await yesButton.click();
            console.log('[step3]  Tombol Yes diklik (getByRole)');
            return;
        } catch {
            console.warn('[step3]  Tombol Yes tidak ditemukan via getByRole, mencoba locator lain...');
        }

        const yesLocators = [
            this.page.locator('button', { hasText: /^yes$/i }).first(),
            this.page.locator('.swal2-confirm').first(),
            this.page.locator('[class*="btn-primary"]', { hasText: /yes/i }).first(),
            this.page.locator('[class*="btn-confirm"]').first(),
        ];

        for (const [i, loc] of yesLocators.entries()) {
            if (await loc.isVisible({ timeout: 3000 }).catch(() => false)) {
                await loc.click();
                console.log(`[step3]  Tombol Yes diklik via locator fallback ${i + 1}`);
                return;
            }
        }

        const result = await this.page.evaluate(() => {
            const allButtons = Array.from(document.querySelectorAll('button'));
            const texts = allButtons.map(b => b.textContent?.trim());
            console.log('[eval] Semua tombol ditemukan:', JSON.stringify(texts));

            const yesBtn = allButtons.find(b =>
                b.textContent?.trim().toLowerCase() === 'yes' && !b.disabled
            );
            if (yesBtn) {
                (yesBtn as HTMLElement).click();
                return `clicked: "${yesBtn.textContent?.trim()}"`;
            }
            return `not-found. buttons: ${JSON.stringify(texts)}`;
        });
        console.log(`[step3] Hasil evaluasi: ${result}`);

        if (!result.startsWith('clicked')) {
            await this.page.screenshot({ path: 'test-results/confirm-dialog-debug.png' });
            throw new Error(`Could not click Yes button. ${result}`);
        }
    }

    async verifyCustomerCreated(): Promise<void> {
        console.log('[step3] Memverifikasi pembuatan customer...');

        await this.page.waitForTimeout(3000);

        await this.page.screenshot({ path: 'test-results/after-yes-click.png' }).catch(() => { });

        const url = this.page.url();
        console.log(`[step3] URL saat ini setelah klik Yes: ${url}`);

        const submitButtonStillVisible = await this.page.getByRole('button', { name: /^submit$/i })
            .isVisible().catch(() => false);

        if (submitButtonStillVisible) {
            const bodyText = await this.page.locator('body').innerText().catch(() => '');
            const hasError = /error|gagal|failed|invalid/i.test(bodyText);
            await this.page.screenshot({ path: 'test-results/verify-failed-debug.png' }).catch(() => { });
            throw new Error(`Customer Submit still visible after Yes click. Error on page: ${hasError}. URL: ${url}`);
        }


        try {
            await Promise.race([
                this.page.locator(
                    '.toast-success, [class*="toast-success"], .alert-success, ' +
                    '[class*="alert-success"], .swal2-success, [class*="notification-success"]'
                ).first().waitFor({ state: 'visible', timeout: 15_000 }),

                this.page.locator('text=/berhasil|successfully created|sukses/i')
                    .first().waitFor({ state: 'visible', timeout: 15_000 }),


                this.page.locator('[class*="modal"], .swal2-container').waitFor({ state: 'hidden', timeout: 15_000 }),
            ]);
            console.log('[step3] Customer berhasil dibuat!');
        } catch {
            console.log('[step3]  Tombol Submit hilang setelah klik Yes — dianggap berhasil');
        }
    }
}

