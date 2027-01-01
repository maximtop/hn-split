/**
 * @file Builds a Hacker News front page look-alike with invented stories.
 *
 * The page uses the site's own stylesheet and icons. Those files belong to Hacker News and are not part of this
 * repository, so they are downloaded on every run and only ever embedded in rendered images.
 */

import { FRONT_PAGE, HN_ORIGIN } from './content.ts';

import type { FrontPageStory } from './content.ts';

const DOWNLOAD_TIMEOUT_MS = 15_000;
const CSS_TYPE = 'text/css';
const SVG_TYPE = 'image/svg+xml';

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
 * @param rank Front page position.
 *
 * @returns Table rows markup.
 */
function storyRows(story: FrontPageStory, rank: number): string {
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
        `<span class="rank">${rank}.</span></td>${ARROW}<td class="title">`,
        `<span class="titleline"><a href="#">${title}</a>`,
        `<span class="sitebit comhead"> (<a href="#"><span class="sitestr">${host}</span></a>)</span></span></td></tr>`,
        '<tr><td colspan="2"></td><td class="subtext"><span class="subline">',
        `<span class="score">${points} points</span> by <a href="#">${user}</a> `,
        `<span class="age"><a href="#">${age}</a></span> | <a href="#">hide</a> | `,
        `<a href="#">${comments}&nbsp;comments</a></span></td></tr><tr style="height:5px"></tr>`,
    ].join('');
}

/**
 * Downloads the site files and renders the front page look-alike.
 *
 * @returns Complete document.
 */
export async function loadFrontPage(): Promise<string> {
    const [stylesheet, triangle, logo] = await Promise.all([
        download('news.css', CSS_TYPE),
        download('triangle.svg', SVG_TYPE),
        download('y18.svg', SVG_TYPE),
    ]);
    const css = stylesheet.replaceAll('url("triangle.svg")', `url("${svgUri(triangle)}")`);

    const stories = [
        '<table border="0" cellpadding="0" cellspacing="0">',
        FRONT_PAGE.map((story, index) => storyRows(story, index + 1)).join(''),
        '</table>',
    ].join('');

    return [
        '<!doctype html><html lang="en"><head><meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Hacker News</title><style>',
        `${css}</style></head><body><center>`,
        '<table id="hnmain" border="0" cellpadding="0" cellspacing="0" width="85%" bgcolor="#f6f6ef">',
        '<tr><td bgcolor="#ff6600"><table border="0" cellpadding="0" cellspacing="0" width="100%" ',
        `style="padding:2px"><tr><td style="width:18px;padding-right:4px"><img src="${svgUri(logo)}" `,
        'width="18" height="18" style="border:1px white solid;display:block"></td>',
        '<td style="line-height:12pt;height:10px"><span class="pagetop"><b class="hnname">',
        '<a href="#">Hacker News</a></b><a href="#">new</a> | <a href="#">past</a> | <a href="#">comments</a> | ',
        '<a href="#">ask</a> | <a href="#">show</a> | <a href="#">jobs</a> | <a href="#">submit</a></span></td>',
        '<td style="text-align:right;padding-right:4px"><span class="pagetop"><a href="#">login</a></span>',
        `</td></tr></table></td></tr><tr style="height:10px"></tr><tr><td>${stories}</td></tr></table></center>`,
        '</body></html>',
    ].join('');
}
