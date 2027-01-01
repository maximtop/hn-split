/**
 * @file Copy and data shown in the store images. The first screenshot shows a real article and its real discussion;
 * the people, sites and threads in every other image are invented.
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
 * One comment of the marquee.
 */
export interface ThreadComment {
    /**
     * Name of the commenter.
     */
    user: string;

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

// A public domain article that has one large Hacker News discussion. The side panel finds the discussion by itself; the
// item only tells the generator which one to expect.
export const REAL_ARTICLE = {
    url: 'https://www.sqlite.org/appfileformat.html',
    address: 'sqlite.org/appfileformat.html',
    discussionUrl: `${HN_ORIGIN}/item?id=18754634`,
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

// Short enough to stay readable when the store shows the marquee at half size.
export const MARQUEE_COMMENT: ThreadComment = { user: 'kestrel_9q', text: 'A cache hides slow queries.' };

export const MARQUEE_REPLY: ThreadComment = { user: 'marrowink', text: 'Ours hid one for two years.' };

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
