/**
 * @file HTML compositions of the store images: five 1280x800 screenshots and the two promo tiles.
 *
 * The popup and the options page are captures of the extension, and the first screenshot shows a live article and its
 * live discussion. The browser toolbar, side panel header, context menu, badge, tooltip and the invented article are
 * drawn here, with extension strings from the captured build's catalog. The Hacker News front page is a look-alike from
 * `hn-pages.ts`.
 */

import {
    ARTICLE,
    CAPTIONS,
    HN_ORIGIN,
    MARQUEE_COMMENT,
    MARQUEE_REPLY,
    REAL_ARTICLE,
    STORY,
    TOOLBAR_BADGE_NOTE,
} from './content.ts';

import type { ThreadComment } from './content.ts';
import type { MessageKey } from '../../src/shared/i18n.ts';

/**
 * English message catalog of the captured build.
 */
export type MessageCatalog = Record<MessageKey, { message: string }>;

/**
 * PNG data URIs of the pages shown in the images.
 */
export interface UiCaptures {
    /**
     * Popup with a found discussion.
     */
    popup: string;

    /**
     * Options page with every setting off.
     */
    options: string;

    /**
     * Live article.
     */
    article: string;

    /**
     * Live discussion of the article at the size of the side panel frame.
     */
    discussion: string;

    /**
     * Look-alike Hacker News front page.
     */
    frontPage: string;
}

/**
 * Material the images are composed from.
 */
export interface CompositionSources {
    /**
     * PNG data URIs of the captured pages.
     */
    captures: UiCaptures;

    /**
     * English catalog of the captured build.
     */
    messages: MessageCatalog;

    /**
     * Data URI of the logo mark.
     */
    logo: string;
}

/**
 * Pixel size of one image.
 */
interface ImageSize {
    /**
     * Width in pixels.
     */
    width: number;

    /**
     * Height in pixels.
     */
    height: number;
}

/**
 * One store image as a standalone document.
 */
export interface Composition extends ImageSize {
    /**
     * File name below `assets/store/`.
     */
    file: string;

    /**
     * Complete document that fills the viewport of the image size.
     */
    html: string;
}

const SLIDE_SIZE = { width: 1280, height: 800 };
const SMALL_PROMO_SIZE = { width: 440, height: 280 };
const MARQUEE_SIZE = { width: 1400, height: 560 };

const BASE_CSS = `
:root{--ink:#232733;--cream:#f7f3ea;--orange:#ff6600;--hn:#f6f6ef}
*{box-sizing:border-box}html,body{margin:0;height:100%;overflow:hidden}
body{font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:var(--ink);
-webkit-font-smoothing:antialiased}`;

const SLIDE_CSS = `${BASE_CSS}
body{display:flex;flex-direction:column;background:#fff}
.band{height:116px;flex:none;background:var(--ink);color:var(--cream);display:flex;align-items:center;
padding:0 48px;gap:24px;border-bottom:8px solid var(--orange)}
.band h1{margin:0;font-size:50px;font-weight:700;letter-spacing:-.02em;white-space:nowrap}
.band p{margin:0 0 0 auto;font-size:24px;color:#ffb27a;font-weight:600;white-space:nowrap}
.bar{height:64px;flex:none;display:flex;align-items:center;gap:20px;padding:0 28px;background:#fff;
border-bottom:1px solid #dcdfe4;position:relative;z-index:2}
.bar .nav{color:#5f6368;display:flex;gap:18px}
.bar .url{flex:1;height:42px;border-radius:21px;background:#eef0f3;display:flex;align-items:center;padding:0 20px;
font-size:20px;color:#3c4043}
.ext{width:36px;height:36px;display:block}
.view{flex:1;min-height:0;display:flex;position:relative;overflow:hidden}
.article{flex:1;padding:44px 48px 0;font-family:Georgia,'Times New Roman',serif;color:#1c1f26;background:#fff}
.article .kicker{font:600 17px system-ui;color:#6b7280;margin:0 0 14px}
.article h2{font-size:50px;line-height:1.1;margin:0 0 26px;letter-spacing:-.015em}
.article p{font-size:24px;line-height:1.5;margin:0 0 20px}
.stat{display:flex;gap:44px;border-block:2px solid #1c1f26;padding:16px 0;margin:0 0 22px;font-family:system-ui}
.stat b{display:block;font-size:38px;line-height:1.1}.stat span{font-size:18px;color:#5b6270}`;

const SIDE_BY_SIDE_CSS = `
.panel{width:566px;flex:none;border-left:8px solid #dfe2e8;display:flex;flex-direction:column}
.ph{height:50px;flex:none;display:flex;align-items:center;gap:12px;padding:0 18px;font-size:19px;font-weight:600}
.ph span{margin-left:auto;color:#5f6368;display:flex}
.pv{overflow:hidden;flex:1}.pv img{width:558px;display:block}
.live{flex:1;min-width:0}.live img{width:100%;display:block}`;

const FIND_DISCUSSION_CSS = `
.article{flex:none;width:720px}.view{background:#fff}
.pop{position:absolute;right:28px;top:0;width:510px;border-radius:0 0 16px 16px;overflow:hidden;
box-shadow:0 0 0 1px #d5d9e0,0 18px 60px rgba(20,24,34,.38);background:#fff}.pop img{width:510px;display:block}
.bar .ext{outline:6px solid #e3e6eb;border-radius:9px;background:#e3e6eb}`;

const OPEN_IN_SPLIT_CSS = `
.hn{background:var(--hn)}.hn>img{width:1280px;height:auto;display:block;align-self:flex-start}
.menu{position:absolute;left:640px;top:104px;width:440px;background:#fff;border-radius:14px;padding:10px;
font-size:25px;box-shadow:0 0 0 1px #cfd3da,0 20px 60px rgba(20,24,34,.4)}
.menu div{padding:9px 18px;border-radius:9px;display:flex;align-items:center;gap:14px}
.menu hr{border:0;border-top:1px solid #dfe2e8;margin:8px 10px}
.menu .on{background:var(--ink);color:#fff;font-weight:600;font-size:30px;padding:12px 18px}`;

const TOOLBAR_BADGE_CSS = `
body{background:#15171d}
.zbar{height:210px;flex:none;background:#2b2e37;display:flex;align-items:center;gap:48px;padding:0 84px 0 48px;
border-bottom:1px solid #434855}
.zurl{flex:1;height:112px;border-radius:56px;background:#17191f;color:#e6e8ec;font-size:44px;display:flex;
align-items:center;padding:0 48px}
.zext{position:relative;width:150px;height:150px;flex:none}.zext img{width:138px;display:block}
.zext b{position:absolute;right:-22px;bottom:-8px;background:var(--orange);color:#202124;font-size:52px;line-height:1;
padding:8px 14px;border-radius:14px;font-weight:700;box-shadow:0 0 0 5px #2b2e37}
.tip{position:absolute;right:48px;top:344px;background:#f4f5f7;color:#202124;font-size:28px;padding:12px 20px;
border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.zart{padding:100px 48px 0;color:#eceef2;font-family:Georgia,serif}
.zart p{font:600 24px system-ui;color:#a3a9b6;margin:0 0 18px}
.zart h2{font-size:82px;line-height:1.08;margin:0 0 30px;letter-spacing:-.015em;max-width:1100px}
.zart .lead{font:32px/1.5 Georgia,serif;color:#cfd3da}`;

const OFF_BY_DEFAULT_CSS = `
.view img{width:1226px;height:auto;display:block;align-self:flex-start;margin:-54px 0 0 27px}`;

const SMALL_PROMO_CSS = `${BASE_CSS}
body{background:var(--orange);padding:22px 20px 20px}
h1{margin:0 0 18px;font-size:38px;line-height:1;letter-spacing:-.03em;font-weight:800;text-align:center;
white-space:nowrap}
.w{display:flex;gap:8px;height:182px}
.w>div{flex:1;padding:18px 16px;border-radius:14px 4px 4px 14px;background:var(--cream)}
.w>div+div{background:var(--ink);color:var(--cream);border-radius:4px 14px 14px 4px;flex:1.12}
h2{margin:0 0 18px;font-size:33px;line-height:1;letter-spacing:-.025em;font-weight:800}
i{display:block;height:12px;border-radius:6px;background:#b9b1a2;margin-bottom:14px}
.w>div+div i{background:var(--cream)}.w>div+div i.r{margin-left:28px;background:var(--orange)}`;

const MARQUEE_CSS = `${BASE_CSS}
body{display:flex;background:var(--orange)}
.l{width:696px;padding:0 0 0 210px;display:flex;flex-direction:column;justify-content:center}
.l h1{font-size:74px;line-height:1.02;letter-spacing:-.035em;font-weight:800;margin:24px 0 18px;text-wrap:balance}
.l p{font-size:27px;line-height:1.3;margin:0;font-weight:500}
.r{flex:1;background:var(--cream);border-left:12px solid var(--ink);padding:0 200px 0 40px;display:flex;
flex-direction:column;justify-content:center;gap:36px}
.c b{display:block;font-size:30px;line-height:1.2;font-weight:500}
.c p{margin:8px 0 0;font-size:52px;line-height:1.15;letter-spacing:-.015em;font-weight:700;text-wrap:balance}
.n{margin-left:8px;padding-left:28px;border-left:8px solid var(--orange)}`;

/**
 * Draws one toolbar icon from an SVG path.
 *
 * @param path Path data on a 24x24 grid.
 *
 * @returns SVG markup.
 */
function strokeIcon(path: string): string {
    return [
        '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ',
        `stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`,
    ].join('');
}

/**
 * Draws a mouse pointer over a slide.
 *
 * @param left Horizontal position in slide pixels.
 * @param top Vertical position in slide pixels.
 *
 * @returns SVG markup.
 */
function cursor(left: number, top: number): string {
    return [
        `<svg style="position:absolute;left:${left}px;top:${top}px;z-index:9" width="40" height="40" `,
        'viewBox="0 0 24 24"><path d="M5 2v18l4.6-4.4 3 6.6 3-1.4-3-6.4H19z" fill="#111" stroke="#fff" ',
        'stroke-width="1.5" stroke-linejoin="round"/></svg>',
    ].join('');
}

/**
 * Builds the shared screenshot layout: a caption band above an interface that runs to the other three edges.
 *
 * @param caption Benefit caption.
 * @param body Markup below the band.
 * @param options Optional parts of the slide.
 * @param options.note Right-aligned band note.
 * @param options.css Slide-specific styles.
 *
 * @returns Complete document.
 */
function slide(
    caption: string,
    body: string,
    { note = '', css = '' }: { note?: string; css?: string } = {},
): string {
    return [
        `<!doctype html><html lang="en"><meta charset="utf-8"><title>${caption}</title><style>${SLIDE_CSS}${css}`,
        `</style><body><div class="band"><h1>${caption}</h1>${note && `<p>${note}</p>`}</div>${body}</body></html>`,
    ].join('');
}

/**
 * Names a store image after its content and pixel size.
 *
 * @param name File name without the size suffix and extension.
 * @param size Pixel size of the image.
 * @param html Complete document.
 *
 * @returns Store image.
 */
function composition(name: string, size: ImageSize, html: string): Composition {
    return { file: `${name}-${size.width}x${size.height}.png`, ...size, html };
}

/**
 * Builds every store image as a standalone document.
 *
 * @param sources Material the images are composed from.
 *
 * @returns Documents and their pixel sizes.
 */
export function buildCompositions(sources: CompositionSources): Composition[] {
    const { captures, messages, logo } = sources;
    const extensionName = messages.extension_name.message;
    const badgeTooltip = messages.badge_comments_available.message.replace('%comments%', String(STORY.comments));

    /**
     * Draws the browser toolbar with the extension icon.
     *
     * @param url Address bar text.
     *
     * @returns Toolbar markup.
     */
    const toolbar = (url: string): string => {
        return [
            `<div class="bar"><div class="nav">${strokeIcon('M19 12H5m6-6-6 6 6 6')}`,
            `${strokeIcon('M5 12h14m-6-6 6 6-6 6')}${strokeIcon('M20 11a8 8 0 1 0-2 6m2-11v5h-5')}</div>`,
            `<div class="url">${url}</div><img class="ext" src="${logo}" alt="">`,
            `${strokeIcon('M12 5h.01M12 12h.01M12 19h.01')}</div>`,
        ].join('');
    };
    const articleToolbar = toolbar(ARTICLE.url.replace('https://', ''));
    const article = [
        `<div class="article"><p class="kicker">${ARTICLE.kicker}</p><h2>${ARTICLE.title}</h2><p>${ARTICLE.lead}</p>`,
        '<div class="stat"><div><b>480 ms</b><span>with the cache</span></div>',
        '<div><b>190 ms</b><span>without it</span></div></div>',
        '<p>The database was fine. The cache was hiding one slow query, and every miss paid for it twice.</p>',
        '<p>So we fixed the query, turned the cache off for a day, and never turned it back on.</p></div>',
    ].join('');

    const sideBySide = slide(CAPTIONS.sideBySide, [
        `${toolbar(REAL_ARTICLE.address)}<div class="view">`,
        `<div class="live"><img src="${captures.article}" alt=""></div>`,
        '<div class="panel"><div class="ph">',
        `<img src="${logo}" width="28" alt="">${extensionName}<span>${strokeIcon('M6 6l12 12M18 6 6 18')}</span>`,
        `</div><div class="pv"><img src="${captures.discussion}" alt=""></div></div></div>`,
    ].join(''), { css: SIDE_BY_SIDE_CSS });

    const findDiscussion = slide(CAPTIONS.findDiscussion, [
        `${articleToolbar}<div class="view">${article}<div class="pop"><img src="${captures.popup}" alt=""></div>`,
        `</div>${cursor(1130, 580)}`,
    ].join(''), { css: FIND_DISCUSSION_CSS });

    const openInSplit = slide(CAPTIONS.openInSplit, [
        `${toolbar(new URL(HN_ORIGIN).host)}<div class="view hn"><img src="${captures.frontPage}" alt="">`,
        '<div class="menu"><div>Open Link in New Tab</div><div>Open Link in New Window</div><hr>',
        '<div>Save Link As…</div><div>Copy Link Address</div><hr>',
        `<div class="on"><img src="${logo}" width="30" alt="">${messages.context_menu_open_in_split.message}</div>`,
        `<hr><div>Inspect</div></div></div>${cursor(960, 552)}`,
    ].join(''), { css: OPEN_IN_SPLIT_CSS });

    const toolbarBadge = slide(CAPTIONS.toolbarBadge, [
        `<div class="zbar"><div class="zurl">${ARTICLE.host}</div><div class="zext"><img src="${logo}" alt="">`,
        `<b>${STORY.comments}</b></div></div><div class="tip">${badgeTooltip}</div>`,
        `<div class="zart"><p>${ARTICLE.kicker}</p><h2>${ARTICLE.title}</h2><p class="lead">${ARTICLE.lead}</p></div>`,
    ].join(''), { note: TOOLBAR_BADGE_NOTE, css: TOOLBAR_BADGE_CSS });

    const offByDefault = slide(
        CAPTIONS.offByDefault,
        `<div class="view"><img src="${captures.options}" alt=""></div>`,
        { css: OFF_BY_DEFAULT_CSS },
    );

    const smallPromo = [
        '<!doctype html><html lang="en"><meta charset="utf-8"><title>Small promo tile</title>',
        `<style>${SMALL_PROMO_CSS}</style><body><h1>${extensionName}</h1><div class="w"><div><h2>Article</h2><i></i>`,
        '<i style="width:84%"></i><i></i><i style="width:62%"></i></div><div><h2>Discussion</h2>',
        '<i style="width:80%"></i><i class="r" style="width:70%"></i><i class="r" style="width:54%"></i>',
        '<i style="width:90%"></i></div></div></body></html>',
    ].join('');

    /**
     * Renders one comment of the marquee.
     *
     * @param threadComment Comment to render.
     * @param className Styles of the comment block.
     *
     * @returns Comment markup.
     */
    const comment = (threadComment: ThreadComment, className: string): string => {
        return `<div class="${className}"><b>${threadComment.user}</b><p>${threadComment.text}</p></div>`;
    };
    const marquee = [
        '<!doctype html><html lang="en"><meta charset="utf-8"><title>Marquee</title>',
        `<style>${MARQUEE_CSS}</style><body><div class="l"><img src="${logo}" width="84" alt="">`,
        `<h1>${extensionName}</h1>`,
        '<p>The discussion for the<br>page you’re reading.</p></div>',
        `<div class="r">${comment(MARQUEE_COMMENT, 'c')}${comment(MARQUEE_REPLY, 'c n')}</div></body></html>`,
    ].join('');

    return [
        composition('screenshot-1-side-by-side', SLIDE_SIZE, sideBySide),
        composition('screenshot-2-find-discussion', SLIDE_SIZE, findDiscussion),
        composition('screenshot-3-open-in-split', SLIDE_SIZE, openInSplit),
        composition('screenshot-4-toolbar-badge', SLIDE_SIZE, toolbarBadge),
        composition('screenshot-5-off-by-default', SLIDE_SIZE, offByDefault),
        composition('small-promo', SMALL_PROMO_SIZE, smallPromo),
        composition('marquee', MARQUEE_SIZE, marquee),
    ];
}
