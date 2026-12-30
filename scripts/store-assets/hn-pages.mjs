/**
 * @file Builds Hacker News look-alike pages with invented content.
 *
 * The pages use the site's own stylesheet and icons. Those files belong to Hacker News and are not part of this
 * repository, so they are downloaded on every run and only ever embedded in rendered images.
 */

import { ARTICLE, FRONT_PAGE, THREAD } from './content.mjs';

const HN_ORIGIN = 'https://news.ycombinator.com';
const INDENT_WIDTH = 40;

/**
 * Downloads one Hacker News static file.
 *
 * @param {string} name File name below the site root.
 * @returns {Promise<string>} File contents.
 * @throws When the site does not answer with a success status.
 */
async function download(name) {
    const response = await fetch(`${HN_ORIGIN}/${name}`);
    if (!response.ok) {
        throw new Error(`Cannot download ${HN_ORIGIN}/${name}: HTTP ${response.status}`);
    }
    return response.text();
}

/**
 * Inlines an SVG document as a data URI.
 *
 * @param {string} svg SVG markup.
 * @returns {string} Data URI.
 */
function svgUri(svg) {
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

const ARROW = '<td valign="top" class="votelinks"><center><a href="#"><div class="votearrow"></div></a></center></td>';

/**
 * Renders the two table rows of one story.
 *
 * @param {object} story Story shown in the row.
 * @param {number} [rank] Front page position; omitted on the discussion page.
 * @returns {string} Table rows markup.
 */
function storyRows({
    title,
    host,
    points,
    user,
    age,
    comments,
}, rank) {
    return [
        '<tr class="athing"><td align="right" valign="top" class="title">',
        `<span class="rank">${rank ? `${rank}.` : ''}</span></td>${ARROW}<td class="title">`,
        `<span class="titleline"><a href="#" data-story>${title}</a>`,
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
 * @param {object} comment Comment to render.
 * @returns {string} Table row markup.
 */
function commentRow({
    depth,
    user,
    age,
    text,
}) {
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
 * Downloads the site files and returns the page builders.
 *
 * @returns {Promise<{threadPage: () => string, frontPage: () => string}>} Builders of the discussion and front pages.
 */
export async function loadHnPages() {
    const [stylesheet, triangle, logo] = await Promise.all(['news.css', 'triangle.svg', 'y18.svg'].map(download));
    const css = stylesheet.replaceAll('url("triangle.svg")', `url("${svgUri(triangle)}")`);

    /**
     * Wraps a table body in the site chrome.
     *
     * @param {string} title Document title.
     * @param {string} body Markup of the content cell.
     * @returns {string} Complete document.
     */
    const page = (title, body) => {
        return [
            '<!doctype html><html lang="en"><head><meta charset="utf-8">',
            `<meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${title}</title><style>`,
            `${css}\n.sp{height:1px;display:block}</style></head><body><center>`,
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
        threadPage: () => page(`${ARTICLE.title} | Hacker News`, [
            `<table class="fatitem" border="0">${storyRows(FRONT_PAGE[0])}</table><br>`,
            `<table border="0" class="comment-tree">${THREAD.map(commentRow).join('')}</table>`,
        ].join('')),
        frontPage: () => page('Hacker News', [
            '<table border="0" cellpadding="0" cellspacing="0">',
            FRONT_PAGE.map((story, index) => storyRows(story, index + 1)).join(''),
            '</table>',
        ].join('')),
    };
}
