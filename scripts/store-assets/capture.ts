/**
 * @file Captures the pages shown in the store images from a built extension.
 *
 * The popup and the options page run against fixture lookup data. The article and its discussion are live pages: the
 * real side panel looks the discussion up, and the pages it pairs are then captured on their own.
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
    REAL_ARTICLE,
    STORY,
} from './content.ts';

import type { MessageCatalog, UiCaptures } from './compositions.ts';
import type { AlgoliaHitFixture, ExtensionContext } from '../../tests/e2e/extension-context.ts';

const CATALOG_LOCALE = 'en';
const ARTICLE_TAB_ID = 7;
const CAPTURE_SCALE = 3;
const ACTION_TIMEOUT_MS = 5000;
const LIVE_SITE_TIMEOUT_MS = 30_000;
// Animation-frame polling stops in the panel page, which stays in the background behind the article tab.
const ACTIVE_TAB_POLL_MS = 100;
const POPUP_VIEWPORT = { width: 380, height: 700 };
const OPTIONS_VIEWPORT = { width: 948, height: 700 };
const SIDE_PANEL_VIEWPORT = { width: 410, height: 900 };
// The shape of the article pane in the slide, just wide enough for the desktop layout of the article.
const ARTICLE_VIEWPORT = { width: 660, height: 574 };
const FRONT_PAGE_VIEWPORT = { width: 740, height: 520 };
// Controls fade from their disabled colors once data loads; this jumps to the final ones.
const SETTLED = { animations: 'disabled' } as const;
const DISCUSSION_FRAME = `iframe.discussion-frame:not([hidden])[src="${REAL_ARTICLE.discussionUrl}"]`;
// Hacker News marks user names only by their profile links.
const USER_NAME = 'a[href^="user?id="]';
const USER_NAME_BLUR = `${USER_NAME} { filter: blur(6px); }`;
const SETTINGS_ERROR = '.settings-status';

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
 * Lets the real side panel look up the live article and captures both pages it pairs, signed out of every site.
 *
 * @param extension Launched extension without network fixtures.
 * @param messages English catalog of the captured build.
 *
 * @returns PNG bytes of the article and of the discussion at the size of the panel frame.
 */
async function captureLivePair(
    extension: ExtensionContext,
    messages: MessageCatalog,
): Promise<{ article: Buffer; discussion: Buffer }> {
    const { context } = extension;
    const live = { timeout: LIVE_SITE_TIMEOUT_MS };
    const article = await context.newPage();
    await article.setViewportSize(ARTICLE_VIEWPORT);
    await article.goto(REAL_ARTICLE.url, live);
    const articleCapture = await article.screenshot();

    const panel = await openExtensionPage(extension, 'side-panel.html', { viewport: SIDE_PANEL_VIEWPORT });
    await article.bringToFront();
    await panel.waitForFunction(async (url) => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        return tab?.url === url;
    }, REAL_ARTICLE.url, { polling: ACTIVE_TAB_POLL_MS });
    // A DOM click keeps the article tab active; a pointer click would bring the panel page to the front.
    await panel
        .getByRole('button', { name: messages.side_panel_check_this_tab.message, disabled: false })
        .evaluate((button: HTMLElement) => button.click());

    const frame = panel.locator(DISCUSSION_FRAME);
    await frame.waitFor(live);
    await panel.frameLocator(DISCUSSION_FRAME).locator('.commtext').first().waitFor(live);
    const frameSize = await frame.evaluate(({ clientWidth, clientHeight }) => ({
        width: clientWidth,
        height: clientHeight,
    }));

    // The panel only wraps the discussion in a borderless iframe, and Chromium rasterizes that cross-origin frame at
    // 1x, so the same page is captured on its own at the frame's exact size.
    const discussion = await context.newPage();
    await discussion.setViewportSize(frameSize);
    await discussion.goto(REAL_ARTICLE.discussionUrl, live);
    // Fails when the site changes these links, so the names of real people never end up readable in the image.
    await discussion.locator(USER_NAME).first().waitFor();
    await discussion.addStyleTag({ content: USER_NAME_BLUR });
    return { article: articleCapture, discussion: await discussion.screenshot() };
}

/**
 * Captures every page the images use from one launched extension.
 *
 * @param extension Launched extension.
 * @param messages English catalog of the captured build.
 * @param frontPage Hacker News front page look-alike.
 *
 * @returns PNG data URIs.
 */
async function capturePages(
    extension: ExtensionContext,
    messages: MessageCatalog,
    frontPage: string,
): Promise<UiCaptures> {
    const { context } = extension;
    context.setDefaultTimeout(ACTION_TIMEOUT_MS);
    const front = await context.newPage();
    await front.setViewportSize(FRONT_PAGE_VIEWPORT);
    await front.setContent(frontPage);
    const frontPageCapture = await front.locator('#hnmain').screenshot();

    await installLookupFixtures(context, { hits: LOOKUP_HITS });
    const popup = await capturePopup(extension, messages);
    const options = await captureOptions(extension, messages);

    await context.unrouteAll();
    const { article, discussion } = await captureLivePair(extension, messages);

    return {
        popup: pngUri(popup),
        options: pngUri(options),
        article: pngUri(article),
        discussion: pngUri(discussion),
        frontPage: pngUri(frontPageCapture),
    };
}

/**
 * Loads a built extension in English and captures every page the images use.
 *
 * @param extensionPath Unpacked extension directory of the version the store images advertise.
 * @param frontPage Hacker News front page look-alike.
 *
 * @returns PNG data URIs and the extension's English catalog.
 */
export async function captureExtension(extensionPath: string, frontPage: string): Promise<ExtensionCapture> {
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
        captures = await capturePages(extension, messages, frontPage);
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
