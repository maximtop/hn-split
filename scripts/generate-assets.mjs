/**
 * @file Renders the extension icons and, when a built extension is given, the store images.
 *
 * `pnpm assets:generate` renders the icons only. `pnpm assets:generate --extension <dir>` also renders the screenshots
 * and promo tiles, capturing the UI from that unpacked build. The build is explicit because store images must show the
 * published version, which is usually older than the checkout.
 */

import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { chromium } from '@playwright/test';

import { captureExtension } from './store-assets/capture.ts';
import { buildCompositions } from './store-assets/compositions.ts';
import { loadFrontPage } from './store-assets/hn-pages.ts';

const ROOT = resolve(import.meta.dirname, '..');
const IDENTITY_DIR = resolve(ROOT, 'assets/identity');
const STORE_DIR = resolve(ROOT, 'assets/store');
const ICONS_DIR = resolve(ROOT, 'public/icons');

const { values: { extension } } = parseArgs({ options: { extension: { type: 'string' } } });

const logo = `data:image/svg+xml;base64,${await readFile(resolve(IDENTITY_DIR, 'logo-mark.svg'), 'base64')}`;

/**
 * Renders the logo mark inside a plain Chromium page and screenshots it at exact pixel dimensions on a transparent
 * background. `artSize` shrinks the artwork inside the canvas (used for the 128 store icon, which needs 96x96 artwork
 * inside 16px transparent padding per Chrome Web Store guidance).
 *
 * @param {import('@playwright/test').Page} page Page used for rendering.
 * @param {number} size Icon width and height.
 * @param {number} [artSize] Artwork width and height.
 */
async function renderIcon(page, size, artSize = size) {
    const out = resolve(ICONS_DIR, `icon-${size}.png`);
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<!doctype html><style>
        html, body { margin: 0; height: 100%; background: transparent; }
        body { display: grid; place-items: center; }
    </style><img width="${artSize}" height="${artSize}" src="${logo}">`);
    await page.screenshot({ path: out, omitBackground: true });
    console.log(`wrote ${out}`);
}

await mkdir(ICONS_DIR, { recursive: true });

const browser = await chromium.launch({ channel: 'chromium', headless: true });
try {
    const page = await browser.newPage();
    for (const size of [16, 32, 48]) {
        await renderIcon(page, size);
    }
    // Store icon: 96x96 artwork centered inside 16px transparent padding.
    await renderIcon(page, 128, 96);

    if (extension === undefined) {
        console.log('no --extension <dir> given, store images are left as they are');
    } else {
        await mkdir(STORE_DIR, { recursive: true });
        const { captures, messages } = await captureExtension(resolve(extension), await loadFrontPage());
        for (const {
            file,
            width,
            height,
            html,
        } of buildCompositions({ captures, messages, logo })) {
            const out = resolve(STORE_DIR, file);
            await page.setViewportSize({ width, height });
            await page.setContent(html);
            await page.screenshot({ path: out });
            console.log(`wrote ${out}`);
        }
    }
} finally {
    await browser.close();
}
