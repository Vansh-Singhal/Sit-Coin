import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import qr from 'qr-image';
import { expect, signIn, test } from './helpers.js';

// A video of Kabir's code, which the browser shows to the page as its camera.
const camera = () => {
    const [width, height, cell] = [640, 480, 12];
    const code = qr.matrix('payfikar:501054394246?amount=120', 'M');
    const [left, top] = [width, height].map((size) => Math.floor((size - code.length * cell) / 2));
    const picture = Buffer.alloc(width * height, 235);
    code.forEach((row, y) => row.forEach((dark, x) => {
        if (dark) for (let line = 0; line < cell; line++) picture.fill(16, (top + y * cell + line) * width + left + x * cell, (top + y * cell + line) * width + left + (x + 1) * cell);
    }));
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'payfikar-')), 'code.y4m');
    fs.writeFileSync(file, Buffer.concat([Buffer.from(`YUV4MPEG2 W${width} H${height} F10:1 Ip A1:1 C420jpeg\nFRAME\n`), picture, Buffer.alloc((width * height) / 2, 128)]));
    return file;
};

test.use({
    permissions: ['camera'],
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${camera()}`] },
});

test('scanning a code fills in who and how much', async ({ page }) => {
    await signIn(page, 'aarav.nair@payfikar.in');
    await page.goto('/send?mode=qr');
    await expect(page.getByText('Kabir Mehta')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Pay ₹120' })).toBeVisible();
});
