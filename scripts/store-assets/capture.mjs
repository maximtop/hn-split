/**
 * @file Captures the real UI of a built extension for the store images, against fixture lookup data.
 */

import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

import { chromium } from '@playwright/test';

// Node 24 strips types natively, so the generator reuses the e2e popup shim instead of duplicating it.
import { shimPopupBrowserCalls } from '../../tests/e2e/extension-context.ts';

import {
    ALTERNATIVE_STORY,
    ARTICLE,
    STORY,
    THREAD,
} from './content.mjs';

const ARTICLE_TAB_ID = 7;
const CAPTURE_SCALE = 3;
const ACTION_TIMEOUT_MS = 5000;
const FRAME_TIMEOUT_MS = 10_000;
const PANEL_SETTLE_MS = 800;
const POPUP_VIEWPORT = { width: 380, height: 700 };
const OPTIONS_VIEWPORT = { width: 948, height: 700 };
const SIDE_PANEL_VIEWPORT = { width: 410, height: 900 };
const FRONT_PAGE_VIEWPORT = { width: 740, height: 520 };
const VISIBLE_FRAME = 'iframe.discussion-frame:not([hidden])';

/**
 * Inlines a captured PNG as a data URI.
 *
 * @param {Buffer} png Image bytes.
 * @returns {string} Data URI.
 */
function pngUri(png) {
    return `data:image/png;base64,${png.toString('base64')}`;
}

/**
 * Builds an HTML route response.
 *
 * @param {string} body Document markup.
 * @returns {{contentType: string, body: string}} Response for `route.fulfill`.
 */
function htmlResponse(body) {
    return { contentType: 'text/html; charset=utf-8', body };
}

/**
 * Tells the extension's own service worker apart from page workers.
 *
 * @param {import('@playwright/test').Worker} worker Candidate worker.
 * @returns {boolean} Whether the worker belongs to an extension.
 */
function isExtensionWorker(worker) {
    return worker.url().startsWith('chrome-extension://');
}

/**
 * Serves the invented article, discussion and search results, so captures never touch the network.
 *
 * @param {import('@playwright/test').BrowserContext} context Extension browser context.
 * @param {() => string} threadPage Builder of the discussion page.
 */
async function installFixtures(context, threadPage) {
    await context.route(`https://${ARTICLE.host}/**`, (route) => route.fulfill(
        htmlResponse(`<!doctype html><title>${ARTICLE.title}</title><h1>${ARTICLE.title}</h1>`),
    ));
    await context.route('https://news.ycombinator.com/item**', (route) => route.fulfill(htmlResponse(threadPage())));
    await context.route('https://hn.algolia.com/api/v1/search**', (route) => {
        const url = new URL(route.request().url()).searchParams.get('query');
        const hits = [{ ...STORY, title: ARTICLE.title }, ALTERNATIVE_STORY].map((story) => ({
            objectID: story.id,
            title: story.title,
            url,
            num_comments: story.comments,
            points: story.points,
            created_at_i: story.createdAt,
        }));
        return route.fulfill({ contentType: 'application/json', json: { hits } });
    });
}

/**
 * Loads a built extension and captures its popup, options page and side panel, plus a Hacker News front page.
 *
 * @param {string} extensionPath Unpacked extension directory of the version the store images advertise.
 * @param {{threadPage: () => string, frontPage: () => string}} hnPages Hacker News page builders.
 * @returns {Promise<{captures: object, messages: object}>} PNG data URIs and the extension's English catalog.
 */
export async function captureExtension(extensionPath, { threadPage, frontPage }) {
    const messages = JSON.parse(await readFile(resolve(extensionPath, '_locales/en/messages.json'), 'utf8'));
    const userDataDir = await mkdtemp(resolve(tmpdir(), 'hn-split-assets-'));
    const context = await chromium.launchPersistentContext(userDataDir, {
        channel: 'chromium',
        headless: true,
        deviceScaleFactor: CAPTURE_SCALE,
        viewport: POPUP_VIEWPORT,
        args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
    });
    try {
        context.setDefaultTimeout(ACTION_TIMEOUT_MS);
        const worker = context.serviceWorkers().find(isExtensionWorker)
            ?? await context.waitForEvent('serviceworker', isExtensionWorker);
        const extensionOrigin = `chrome-extension://${new URL(worker.url()).host}`;
        await installFixtures(context, threadPage);

        /**
         * Opens one extension page in the light theme with animations off.
         *
         * @param {string} file Page file name.
         * @param {{width: number, height: number}} viewport Page size.
         * @param {(page: import('@playwright/test').Page) => Promise<void>} [beforeNavigate] Hook run before loading.
         * @returns {Promise<import('@playwright/test').Page>} Loaded page.
         */
        const openExtensionPage = async (file, viewport, beforeNavigate) => {
            const page = await context.newPage();
            await page.setViewportSize(viewport);
            await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
            await beforeNavigate?.(page);
            await page.goto(`${extensionOrigin}/${file}`);
            return page;
        };

        const popup = await openExtensionPage('popup.html', POPUP_VIEWPORT, (page) => shimPopupBrowserCalls(page, {
            articleTabId: ARTICLE_TAB_ID,
            pageUrl: ARTICLE.url,
        }));
        await popup.getByRole('button', { name: messages.open_primary_discussion.message }).waitFor();
        await popup.getByRole('button', { name: messages.availability_settings.message }).waitFor();
        const popupCapture = await popup.locator('main').screenshot();

        const options = await openExtensionPage('options.html', OPTIONS_VIEWPORT);
        await options.getByRole('heading', { name: messages.options_heading.message }).waitFor();
        const optionsCapture = await options.screenshot();

        // A real panel page bound to the real background worker, asked for the active article tab.
        const article = await context.newPage();
        await article.goto(ARTICLE.url);
        const panel = await openExtensionPage('side-panel.html', SIDE_PANEL_VIEWPORT);
        await article.bringToFront();
        await panel.waitForTimeout(PANEL_SETTLE_MS);
        const check = panel.getByRole('button', { name: messages.side_panel_check_this_tab.message });
        if (await check.count()) {
            await check.evaluate((button) => button.click());
        }
        await panel.locator(VISIBLE_FRAME).waitFor({ timeout: FRAME_TIMEOUT_MS });
        await panel.frameLocator(VISIBLE_FRAME).getByText(THREAD[0].text).waitFor();
        // The panel only wraps the thread in a borderless iframe, and Chromium rasterizes that cross-origin frame
        // at 1x. Once the real panel has loaded it, render the same document at the frame's exact size.
        const frame = await panel.locator(VISIBLE_FRAME).boundingBox();
        const thread = await context.newPage();
        await thread.setViewportSize({ width: Math.round(frame.width), height: Math.round(frame.height) });
        await thread.setContent(threadPage());
        const sidePanelCapture = await thread.screenshot();

        const front = await context.newPage();
        await front.setViewportSize(FRONT_PAGE_VIEWPORT);
        await front.setContent(frontPage());
        const frontPageCapture = await front.locator('#hnmain').screenshot();

        return {
            captures: {
                popup: pngUri(popupCapture),
                options: pngUri(optionsCapture),
                sidePanel: pngUri(sidePanelCapture),
                frontPage: pngUri(frontPageCapture),
            },
            messages,
        };
    } finally {
        await context.close();
        await rm(userDataDir, { force: true, recursive: true });
    }
}
