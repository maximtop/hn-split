/**
 * @file Builds Hacker News look-alike pages with invented content.
 *
 * The pages use the site's own stylesheet and icons. Those files belong to Hacker News and are not part of this
 * repository, so they are downloaded on every run and only ever embedded in rendered images.
 */

import {
    ARTICLE,
    FRONT_PAGE,
    HN_ORIGIN,
    THREAD,
} from './content.ts';

import type { FrontPageStory, ThreadComment } from './content.ts';

const INDENT_WIDTH = 40;
const DOWNLOAD_TIMEOUT_MS = 15_000;
const CSS_TYPE = 'text/css';
const SVG_TYPE = 'image/svg+xml';

/**
 * Complete documents of the two look-alike pages.
 */
export interface HnPages {
    /**
     * Discussion page of the article.
     */
    threadPage: string;

    /**
     * Front page with the article's story on top.
     */
    frontPage: string;
}

/**
 * Downloads one Hacker News static file.
 *
 * @param name File name below the site root.
 * @param expectedType Media type the file must be served with.
 *
 * @returns File contents.
 *
 * @throws When the site does not answer in time, or answers with an error status or another media type.
 */
async function download(name: string, expectedType: string): Promise<string> {
    const url = `${HN_ORIGIN}/${name}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
    if (!response.ok) {
        throw new Error(`Cannot download ${url}: HTTP ${response.status}`);
    }
    const type = response.headers.get('content-type');
    if (!type?.startsWith(expectedType)) {
        throw new Error(`Cannot use ${url}: expected ${expectedType}, got ${type}`);
    }
    return response.text();
}

/**
 * Inlines an SVG document as a data URI.
 *
 * @param svg SVG markup.
 *
 * @returns Data URI.
 */
function svgUri(svg: string): string {
    return `data:${SVG_TYPE};base64,${Buffer.from(svg).toString('base64')}`;
}

const ARROW = '<td valign="top" class="votelinks"><center><a href="#"><div class="votearrow"></div></a></center></td>';

/**
 * Renders the two table rows of one story.
 *
 * @param story Story shown in the row.
 * @param rank Front page position; omitted on the discussion page.
 *
 * @returns Table rows markup.
 */
function storyRows(story: FrontPageStory, rank?: number): string {
    const {
        title,
        host,
        points,
        user,
        age,
        comments,
    } = story;
    return [
        '<tr class="athing"><td align="right" valign="top" class="title">',
        `<span class="rank">${rank ? `${rank}.` : ''}</span></td>${ARROW}<td class="title">`,
        `<span class="titleline"><a href="#">${title}</a>`,
        `<span class="sitebit comhead"> (<a href="#"><span class="sitestr">${host}</span></a>)</span></span></td></tr>`,
        '<tr><td colspan="2"></td><td class="subtext"><span class="subline">',
        `<span class="score">${points} points</span> by <a href="#">${user}</a> `,
        `<span class="age"><a href="#">${age}</a></span> | <a href="#">hide</a> | `,
        `<a href="#">${comments}&nbsp;comments</a></span></td></tr><tr style="height:5px"></tr>`,
    ].join('');
}

/**
 * Renders one comment of the thread.
 *
 * @param comment Comment to render.
 *
 * @returns Table row markup.
 */
function commentRow(comment: ThreadComment): string {
    const {
        depth,
        user,
        age,
        text,
    } = comment;
    // The mobile rules of the site stylesheet select the indent image by this exact `src` and `width`.
    return [
        '<tr class="athing comtr"><td><table border="0"><tr><td class="ind">',
        `<img src="s.gif" onerror="this.style.visibility='hidden'" height="1" width="${depth * INDENT_WIDTH}"></td>`,
        `${ARROW}<td class="default"><div style="margin-top:2px;margin-bottom:-10px"><span class="comhead">`,
        `<a href="#">${user}</a> <span class="age"><a href="#">${age}</a></span> <a class="togg" href="#">[–]</a>`,
        `</span></div><br><div class="comment"><div class="commtext c00">${text}</div><div class="reply">`,
        '<p><font size="1"><u><a href="#">reply</a></u></font></p></div></div></td></tr></table></td></tr>',
    ].join('');
}

/**
 * Downloads the site files and renders the look-alike pages.
 *
 * @returns Discussion and front page documents.
 */
export async function loadHnPages(): Promise<HnPages> {
    const [stylesheet, triangle, logo] = await Promise.all([
        download('news.css', CSS_TYPE),
        download('triangle.svg', SVG_TYPE),
        download('y18.svg', SVG_TYPE),
    ]);
    const css = stylesheet.replaceAll('url("triangle.svg")', `url("${svgUri(triangle)}")`);

    /**
     * Wraps a table body in the site chrome.
     *
     * @param title Document title.
     * @param body Markup of the content cell.
     *
     * @returns Complete document.
     */
    const page = (title: string, body: string): string => {
        return [
            '<!doctype html><html lang="en"><head><meta charset="utf-8">',
            `<meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${title}</title><style>`,
            `${css}</style></head><body><center>`,
            '<table id="hnmain" border="0" cellpadding="0" cellspacing="0" width="85%" bgcolor="#f6f6ef">',
            '<tr><td bgcolor="#ff6600"><table border="0" cellpadding="0" cellspacing="0" width="100%" ',
            `style="padding:2px"><tr><td style="width:18px;padding-right:4px"><img src="${svgUri(logo)}" `,
            'width="18" height="18" style="border:1px white solid;display:block"></td>',
            '<td style="line-height:12pt;height:10px"><span class="pagetop"><b class="hnname">',
            '<a href="#">Hacker News</a></b><a href="#">new</a> | <a href="#">past</a> | <a href="#">comments</a> | ',
            '<a href="#">ask</a> | <a href="#">show</a> | <a href="#">jobs</a> | <a href="#">submit</a></span></td>',
            '<td style="text-align:right;padding-right:4px"><span class="pagetop"><a href="#">login</a></span>',
            `</td></tr></table></td></tr><tr style="height:10px"></tr><tr><td>${body}</td></tr></table></center>`,
            '</body></html>',
        ].join('');
    };

    return {
        threadPage: page(`${ARTICLE.title} | Hacker News`, [
            `<table class="fatitem" border="0">${storyRows(FRONT_PAGE[0])}</table><br>`,
            `<table border="0" class="comment-tree">${THREAD.map(commentRow).join('')}</table>`,
        ].join('')),
        frontPage: page('Hacker News', [
            '<table border="0" cellpadding="0" cellspacing="0">',
            FRONT_PAGE.map((story, index) => storyRows(story, index + 1)).join(''),
            '</table>',
        ].join('')),
    };
}
