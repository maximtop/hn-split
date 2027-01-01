/**
 * @file Captures the real UI of a built extension for the store images, against fixture lookup data.
 *
 * Only the popup and the options page end up in the images as captures of the extension. The Hacker News pages are
 * look-alikes: the real side panel is opened to check that it loads the thread and to measure its frame.
 */

import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Node 24 strips types natively, so the generator reuses the e2e helpers instead of duplicating them.
import {
    installLookupFixtures,
    launchExtensionContext,
    openExtensionPage,
    shimPopupBrowserCalls,
} from '../../tests/e2e/extension-context.ts';

import {
    ALTERNATIVE_STORY,
    ARTICLE,
    HN_ORIGIN,
    STORY,
    THREAD,
} from './content.ts';

import type { MessageCatalog, UiCaptures } from './compositions.ts';
import type { HnPages } from './hn-pages.ts';
import type { AlgoliaHitFixture, ExtensionContext } from '../../tests/e2e/extension-context.ts';
import type { BrowserContext, Page } from '@playwright/test';

const CATALOG_LOCALE = 'en';
const ARTICLE_TAB_ID = 7;
const CAPTURE_SCALE = 3;
const ACTION_TIMEOUT_MS = 5000;
const FRAME_TIMEOUT_MS = 10_000;
// Animation-frame polling stops in the panel page, which stays in the background behind the article tab.
const ACTIVE_TAB_POLL_MS = 100;
const POPUP_VIEWPORT = { width: 380, height: 700 };
const OPTIONS_VIEWPORT = { width: 948, height: 700 };
const SIDE_PANEL_VIEWPORT = { width: 410, height: 900 };
const FRONT_PAGE_VIEWPORT = { width: 740, height: 520 };
// Controls fade from their disabled colors once data loads; this jumps to the final ones.
const SETTLED = { animations: 'disabled' } as const;
const VISIBLE_FRAME = 'iframe.discussion-frame:not([hidden])';
const SETTINGS_ERROR = '.settings-status';
const TRANSPARENT_GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

const LOOKUP_HITS: AlgoliaHitFixture[] = [{ ...STORY, title: ARTICLE.title }, ALTERNATIVE_STORY].map((story) => ({
    objectID: story.id,
    title: story.title,
    num_comments: story.comments,
    points: story.points,
    created_at_i: story.createdAt,
}));

/**
 * Everything the compositions need from one built extension.
 */
export interface ExtensionCapture {
    /**
     * PNG data URIs of the captured pages.
     */
    captures: UiCaptures;

    /**
     * English catalog of the captured build.
     */
    messages: MessageCatalog;
}

/**
 * Inlines a captured PNG as a data URI.
 *
 * @param png Image bytes.
 *
 * @returns Data URI.
 */
function pngUri(png: Buffer): string {
    return `data:image/png;base64,${png.toString('base64')}`;
}

/**
 * Builds an HTML route response.
 *
 * @param body Document markup.
 *
 * @returns Response for `route.fulfill`.
 */
function htmlResponse(body: string): { contentType: string; body: string } {
    return { contentType: 'text/html; charset=utf-8', body };
}

/**
 * Serves the invented article, discussion and search results, so captures never touch the network.
 *
 * @param context Extension browser context.
 * @param threadPage Markup of the discussion page.
 */
async function installFixtures(context: BrowserContext, threadPage: string): Promise<void> {
    await installLookupFixtures(context, { hits: LOOKUP_HITS });
    await context.route(`https://${ARTICLE.host}/**`, (route) => route.fulfill(
        htmlResponse(`<!doctype html><title>${ARTICLE.title}</title><h1>${ARTICLE.title}</h1>`),
    ));
    await context.route(`${HN_ORIGIN}/item**`, (route) => route.fulfill(htmlResponse(threadPage)));
    await context.route(
        `${HN_ORIGIN}/s.gif`,
        (route) => route.fulfill({ contentType: 'image/gif', body: TRANSPARENT_GIF }),
    );
}

/**
 * Captures the popup with a found discussion and one alternative.
 *
 * @param extension Launched extension.
 * @param messages English catalog of the captured build.
 *
 * @returns PNG bytes.
 */
async function capturePopup(extension: ExtensionContext, messages: MessageCatalog): Promise<Buffer> {
    const popup = await openExtensionPage(extension, 'popup.html', {
        viewport: POPUP_VIEWPORT,
        beforeNavigate: (page) => shimPopupBrowserCalls(page, {
            articleTabId: ARTICLE_TAB_ID,
            pageUrl: ARTICLE.url,
        }),
    });
    // A partial match on purpose: the accessible name of the button also carries the story title and its metrics.
    await popup.getByRole('button', { name: messages.open_primary_discussion.message }).waitFor();
    await popup.getByRole('button', { name: messages.availability_settings.message }).waitFor();
    return popup.locator('main').screenshot(SETTLED);
}

/**
 * Captures the options page once every setting has loaded as off.
 *
 * @param extension Launched extension.
 * @param messages English catalog of the captured build.
 *
 * @returns PNG bytes.
 *
 * @throws When the page reports that a setting could not be loaded.
 */
async function captureOptions(extension: ExtensionContext, messages: MessageCatalog): Promise<Buffer> {
    const options = await openExtensionPage(extension, 'options.html', { viewport: OPTIONS_VIEWPORT });
    await options.getByRole('heading', { name: messages.options_heading.message }).waitFor();
    // Switches are drawn as off and disabled until their settings load, so the picture needs enabled ones. The input
    // itself is visually hidden behind the drawn track, hence `attached`.
    for (const { message } of [
        messages.automatic_badge_label,
        messages.side_panel_follow_label,
        messages.article_click_open_label,
    ]) {
        await options
            .getByRole('switch', { name: message, checked: false, disabled: false })
            .waitFor({ state: 'attached' });
    }
    // A failed load also leaves an enabled switch that is off, but reports an error.
    const errors = await options.locator(SETTINGS_ERROR).allInnerTexts();
    if (errors.length > 0) {
        throw new Error(`The options page could not load its settings: ${errors.join(' ')}`);
    }
    return options.screenshot(SETTLED);
}

/**
 * Opens the real side panel next to the article and waits until it shows the discussion.
 *
 * @param extension Launched extension.
 * @param messages English catalog of the captured build.
 *
 * @returns Size of the discussion frame inside the panel.
 *
 * @throws When the discussion frame has no layout box.
 */
async function measurePanelFrame(
    extension: ExtensionContext,
    messages: MessageCatalog,
): Promise<{ width: number; height: number }> {
    const article = await extension.context.newPage();
    await article.goto(ARTICLE.url);
    const panel: Page = await openExtensionPage(extension, 'side-panel.html', { viewport: SIDE_PANEL_VIEWPORT });
    await article.bringToFront();
    await panel.waitForFunction(async (url) => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        return tab?.url === url;
    }, ARTICLE.url, { polling: ACTIVE_TAB_POLL_MS });

    const check = panel.getByRole('button', {
        name: messages.side_panel_check_this_tab.message,
        disabled: false,
    });
    const frame = panel.locator(VISIBLE_FRAME);
    await check.or(frame).first().waitFor({ timeout: FRAME_TIMEOUT_MS });
    if (await check.isVisible()) {
        // A DOM click keeps the article tab active; a pointer click would bring the panel page to the front.
        await check.evaluate((button: HTMLElement) => button.click());
    }
    await frame.waitFor({ timeout: FRAME_TIMEOUT_MS });
    await panel.frameLocator(VISIBLE_FRAME).getByText(THREAD[0].text).waitFor();
    const box = await frame.boundingBox();
    if (box === null) {
        throw new Error('The discussion frame of the side panel has no size');
    }
    return { width: Math.round(box.width), height: Math.round(box.height) };
}

/**
 * Captures every page the images use from one launched extension.
 *
 * @param extension Launched extension.
 * @param messages English catalog of the captured build.
 * @param hnPages Hacker News look-alike pages.
 *
 * @returns PNG data URIs.
 */
async function capturePages(
    extension: ExtensionContext,
    messages: MessageCatalog,
    hnPages: HnPages,
): Promise<UiCaptures> {
    const { context } = extension;
    context.setDefaultTimeout(ACTION_TIMEOUT_MS);
    await installFixtures(context, hnPages.threadPage);

    const popup = await capturePopup(extension, messages);
    const options = await captureOptions(extension, messages);

    // The panel only wraps the thread in a borderless iframe, and Chromium rasterizes that cross-origin frame at 1x.
    // Once the real panel has loaded it, render the same document at the frame's exact size.
    const frameSize = await measurePanelFrame(extension, messages);
    const thread = await context.newPage();
    await thread.setViewportSize(frameSize);
    await thread.setContent(hnPages.threadPage);
    const sidePanel = await thread.screenshot();

    const front = await context.newPage();
    await front.setViewportSize(FRONT_PAGE_VIEWPORT);
    await front.setContent(hnPages.frontPage);
    const frontPage = await front.locator('#hnmain').screenshot();

    return {
        popup: pngUri(popup),
        options: pngUri(options),
        sidePanel: pngUri(sidePanel),
        frontPage: pngUri(frontPage),
    };
}

/**
 * Loads a built extension in English and captures its popup and options page, plus the Hacker News look-alike pages.
 *
 * @param extensionPath Unpacked extension directory of the version the store images advertise.
 * @param hnPages Hacker News look-alike pages.
 *
 * @returns PNG data URIs and the extension's English catalog.
 */
export async function captureExtension(extensionPath: string, hnPages: HnPages): Promise<ExtensionCapture> {
    const messages = JSON.parse(
        await readFile(resolve(extensionPath, '_locales', CATALOG_LOCALE, 'messages.json'), 'utf8'),
    ) as MessageCatalog;
    const extension = await launchExtensionContext({
        extensionPath,
        catalogLocale: CATALOG_LOCALE,
        deviceScaleFactor: CAPTURE_SCALE,
        viewport: POPUP_VIEWPORT,
    });
    let captures: UiCaptures;
    try {
        captures = await capturePages(extension, messages, hnPages);
    } catch (error) {
        // The capture failure is the one to report, so a failing cleanup must not replace it.
        await extension.dispose().catch((disposeError: unknown) => {
            console.error('Cannot clean up after a failed capture:', disposeError);
        });
        throw error;
    }
    await extension.dispose();
    return { captures, messages };
}
