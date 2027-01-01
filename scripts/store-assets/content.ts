/**
 * @file Copy and invented data shown in the store images. No real people, sites or threads.
 *
 * The screenshot captions live here, not in `assets/store-listings/`: the images are English only and are uploaded as
 * the Global set.
 */

/**
 * One story row of a Hacker News page.
 */
export interface FrontPageStory {
    /**
     * Story title.
     */
    title: string;

    /**
     * Host of the linked article.
     */
    host: string;

    /**
     * Number of points.
     */
    points: number;

    /**
     * Name of the submitter.
     */
    user: string;

    /**
     * Relative submission time.
     */
    age: string;

    /**
     * Number of comments.
     */
    comments: number;
}

/**
 * One comment of the discussion.
 */
export interface ThreadComment {
    /**
     * Nesting level, zero for a top-level comment.
     */
    depth: number;

    /**
     * Name of the commenter.
     */
    user: string;

    /**
     * Relative comment time.
     */
    age: string;

    /**
     * Comment body.
     */
    text: string;
}

export const HN_ORIGIN = 'https://news.ycombinator.com';

const ARTICLE_URL = 'https://fieldnotes.example.com/we-deleted-our-cache';

export const CAPTIONS = {
    sideBySide: 'Read an article beside its HN discussion',
    findDiscussion: 'Find the exact Hacker News discussion',
    openInSplit: 'Open a link with its discussion',
    toolbarBadge: 'See comment counts in your toolbar',
    offByDefault: 'Automatic checks are off by default',
};

export const TOOLBAR_BADGE_NOTE = 'Optional · Off by default';

export const ARTICLE = {
    url: ARTICLE_URL,
    host: new URL(ARTICLE_URL).host,
    title: 'We deleted our cache and the site got faster',
    kicker: 'Field Notes · 6 min read',
    lead: 'Last spring our product pages took half a second to load. We blamed the database, so we put a bigger cache '
        + 'in front of it.',
};

export const STORY = {
    id: '424242',
    comments: 128,
    points: 342,
    user: 'tallgrass_dev',
    age: '4 hours ago',
    createdAt: 1_796_000_000,
};

export const ALTERNATIVE_STORY = {
    id: '424243',
    title: 'We deleted our cache (and what broke)',
    comments: 47,
    points: 156,
    createdAt: 1_780_000_000,
};

export const THREAD = [
    {
        depth: 0,
        user: 'kestrel_9q',
        age: '3 hours ago',
        text: 'A cache hides slow queries until the day it goes down. Ours masked a missing index for two years.',
    },
    {
        depth: 1,
        user: 'marrowink',
        age: '2 hours ago',
        text: 'Same here. We found ours when the cache node died on a Sunday.',
    },
    {
        depth: 2,
        user: 'nettle_ops',
        age: '2 hours ago',
        text: 'And nobody had ever load-tested the cold path?',
    },
    {
        depth: 0,
        user: 'plainquery',
        age: '3 hours ago',
        text: 'Worth noting: their whole dataset fits in RAM. If yours doesn’t, keep the cache.',
    },
    {
        depth: 1,
        user: STORY.user,
        age: '2 hours ago',
        text: 'Author here. Yes, 40 GB of data on a 64 GB machine. That belonged in the first paragraph.',
    },
    {
        depth: 0,
        user: 'copperjay',
        age: '1 hour ago',
        text: 'The best part is the graph of support tickets about stale prices going to zero.',
    },
    {
        depth: 1,
        user: 'sundial42x',
        age: '1 hour ago',
        text: 'Correctness is a feature users notice.',
    },
] as const satisfies readonly ThreadComment[];

export const FRONT_PAGE = [
    {
        title: ARTICLE.title,
        host: ARTICLE.host,
        points: STORY.points,
        user: STORY.user,
        age: STORY.age,
        comments: STORY.comments,
    },
    {
        title: 'A field guide to reading other people’s code',
        host: 'slowreader.example.com',
        points: 287,
        user: 'fernwright',
        age: '6 hours ago',
        comments: 94,
    },
    {
        title: 'Show HN: A paper calendar that syncs over radio',
        host: 'inkwave.example.com',
        points: 241,
        user: 'quietmodem',
        age: '5 hours ago',
        comments: 73,
    },
    {
        title: 'The spreadsheet that ran a railway',
        host: 'signalbox.example.com',
        points: 198,
        user: 'oddlotte',
        age: '8 hours ago',
        comments: 112,
    },
    {
        title: 'Why old elevators feel faster',
        host: 'verticals.example.com',
        points: 176,
        user: 'harbor_lint',
        age: '7 hours ago',
        comments: 58,
    },
    {
        title: 'Compilers for people who like gardening',
        host: 'greenlex.example.com',
        points: 151,
        user: 'plainquery',
        age: '9 hours ago',
        comments: 36,
    },
    {
        title: 'The lighthouse keeper’s backup strategy',
        host: 'northlamp.example.com',
        points: 143,
        user: 'quietmodem',
        age: '10 hours ago',
        comments: 41,
    },
] as const satisfies readonly FrontPageStory[];
