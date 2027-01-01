import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import messages from '../public/_locales/en/messages.json';
import { captureExtension } from '../scripts/store-assets/capture';
import { buildCompositions } from '../scripts/store-assets/compositions';
import { loadHnPages } from '../scripts/store-assets/hn-pages';

import { launchExtensionContext } from './e2e/extension-context';

vi.mock('./e2e/extension-context', () => ({
    installLookupFixtures: vi.fn(),
    launchExtensionContext: vi.fn(),
    openExtensionPage: vi.fn(),
    shimPopupBrowserCalls: vi.fn(),
}));

const ROOT = resolve(import.meta.dirname, '..');
const STORE_DIRECTORY = resolve(ROOT, 'assets/store');
const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;

/**
 * Serves the site files with the right media types, except for one overridden response.
 *
 * @param brokenFile - Name of the file whose response is replaced.
 * @param broken - Builds the replacement response.
 */
function stubSiteFiles(brokenFile?: string, broken?: () => Response): void {
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
        init.signal?.throwIfAborted();
        if (brokenFile !== undefined && broken !== undefined && url.endsWith(`/${brokenFile}`)) {
            return broken();
        }
        const type = url.endsWith('.css') ? 'text/css; charset=utf-8' : 'image/svg+xml';
        return new Response('', { headers: { 'content-type': type } });
    }));
}

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('committed store images', () => {
    it('match the names and pixel sizes of the compositions', async () => {
        const capture = 'data:,';
        const expected = buildCompositions({
            captures: {
                popup: capture,
                options: capture,
                sidePanel: capture,
                frontPage: capture,
            },
            messages,
            logo: capture,
        }).map(({ file, width, height }) => ({ file, width, height }));

        const files = (await readdir(STORE_DIRECTORY)).filter((name) => name.endsWith('.png'));
        const committed = await Promise.all(files.map(async (file) => {
            const png = await readFile(resolve(STORE_DIRECTORY, file));
            return {
                file,
                width: png.readUInt32BE(PNG_WIDTH_OFFSET),
                height: png.readUInt32BE(PNG_HEIGHT_OFFSET),
            };
        }));

        const byName = (a: { file: string }, b: { file: string }) => {
            return a.file.localeCompare(b.file);
        };
        expect(committed.sort(byName)).toEqual(expected.sort(byName));
    });
});

describe('loadHnPages', () => {
    it('builds both pages from the downloaded files', async () => {
        stubSiteFiles();
        const { threadPage, frontPage } = await loadHnPages();
        expect(threadPage).toContain('comment-tree');
        expect(frontPage).toContain('hnmain');
    });

    it('rejects an error status with the file name and the status', async () => {
        stubSiteFiles('triangle.svg', () => new Response('', { status: 503 }));
        await expect(loadHnPages()).rejects.toThrow(/triangle\.svg.*503/u);
    });

    it('rejects a page served instead of a site file', async () => {
        stubSiteFiles('news.css', () => new Response('<html>', { headers: { 'content-type': 'text/html' } }));
        await expect(loadHnPages()).rejects.toThrow(/news\.css.*text\/html/u);
    });

    it('rejects when a download runs out of time', async () => {
        vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort(new Error('timed out')));
        stubSiteFiles();
        await expect(loadHnPages()).rejects.toThrow('timed out');
    });
});

describe('captureExtension', () => {
    it('cleans up and keeps the capture error when closing the browser fails too', async () => {
        const captureError = new Error('capture failed');
        const dispose = vi.fn().mockRejectedValue(new Error('close failed'));
        vi.mocked(launchExtensionContext).mockResolvedValue({
            context: {
                setDefaultTimeout: () => {
                    throw captureError;
                },
            },
            dispose,
        } as never);
        vi.spyOn(console, 'error').mockImplementation(() => {});

        await expect(captureExtension(resolve(ROOT, 'public'), { threadPage: '', frontPage: '' }))
            .rejects.toBe(captureError);
        expect(dispose).toHaveBeenCalledOnce();
    });
});
