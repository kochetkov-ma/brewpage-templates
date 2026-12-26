// One template on a local Page data server: own port, own data, any number of visitors, no outside host.
// By hand: node tests/fixtures.js <slug>
import { chromium, expect, test as base } from '@playwright/test';
import { createDev } from 'brewpage-data/dev';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { REPO, ROOT, has, read, settings } from '../scripts/docs.mjs';

export { expect };

// Says who the visitor is on the local server: `v:<name>` or `owner`.
const COOKIE = 'bp-dev-v';
// Second wall behind the routes, for sockets too: no name but localhost resolves.
const LOCAL_ONLY = '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1';
// A Mac draws WebGL with its graphics card: in software a busy one needs a second for a frame. No usable card: Chromium goes back to software.
const ARGS = [LOCAL_ONLY, ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])];
// A request to an outside host, stopped by the routes or, for a socket, by the second wall.
const OUTSIDE = /^outside request|ERR_NAME_NOT_RESOLVED/;
const PUBLIC = /^https:\/\/brewpage\.app\/(js\/state[\w-]*\.js|vendor\/three\/[\w./-]+\.js)$/;

// Public scripts are read once per worker.
const scripts = new Map();
async function publicScript(url) {
    if (!scripts.has(url)) {
        const answer = await fetch(url);
        if (!answer.ok) throw new Error(`${url} answered ${answer.status}`);
        scripts.set(url, await answer.text());
    }
    return scripts.get(url);
}

// Settings come from the page's own bp-template-state block, with `demo` from demo.json (the page as BrewPage demonstrates it).
async function serve(slug, demo) {
    const state = demo ? JSON.parse(read(`templates/${slug}/demo.json`)) : settings(slug);
    // The local server insists on server code: a page without any gets an endpoint nobody calls.
    const stub = has(`templates/${slug}/lambda.js`) ? {} : { source: 'export const endpoints = { none() {} };' };
    const dev = await createDev({ dir: join(ROOT, 'templates', slug), kind: 'html', state, ...stub });
    const { url } = await dev.listen();
    const wrapper = createServer((_, res) => res.setHeader('content-type', 'text/html; charset=utf-8').end(wrapperPage(slug, url)));
    await new Promise((done) => { wrapper.listen(0, '127.0.0.1', done); });
    const close = async () => {
        wrapper.close();
        wrapper.closeAllConnections();
        await dev.close();
    };
    const fileLists = Object.entries(state.collections ?? {}).filter(([, list]) => list.files).map(([name]) => [name, true]);
    return { slug, dev, url, framedUrl: `http://localhost:${wrapper.address().port}/`, close, fileLists, files: new Map() };
}

// Another port is the same site but another origin, like brewpage.app around <name>.brewpage.app.
function wrapperPage(slug, url) {
    const downloads = slug === 'file-drop' ? 'allow-downloads' : '';
    return `<!doctype html><title>Framed</title><meta name="viewport" content="width=device-width, initial-scale=1">
<style>:root { color-scheme: light dark } body { margin: 1rem } iframe { display: block; width: 100%; height: 640px; border: 0 }</style>
<iframe title="Page" src="${url}" allow="clipboard-write; fullscreen"
sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-same-origin ${downloads}"></iframe>`;
}

// The local server takes no uploads: lists with `files: true` get theirs answered here, readable by their visitor and the author.
async function answerFiles(context, { url, fileLists, files }) {
    await context.route(`${url}_bp/state/v1`, async (route) => {
        const response = await route.fetch();
        await route.fulfill({ response, json: { ...await response.json(), files: Object.fromEntries(fileLists) } });
    });
    await context.route(/\/_bp\/state\/v1\/[\w-]+\/_files(\/|$)/, async (route) => {
        const request = route.request();
        const { pathname } = new URL(request.url());
        const visitor = (await context.cookies(url)).find((cookie) => cookie.name === COOKIE)?.value;
        if (request.method() === 'POST') {
            const headers = request.headers(), body = request.postDataBuffer();
            const id = randomBytes(16).toString('base64url'), contentType = headers['content-type'];
            files.set(`${pathname}/${id}`, { body, contentType, visitor });
            const name = decodeURIComponent(headers['x-bp-name']);
            const json = { id, url: `${pathname}/${id}`, name, contentType, sizeBytes: body.length, createdAt: new Date().toISOString() };
            return route.fulfill({ status: 201, json });
        }
        const file = files.get(pathname);
        if (!file || ![file.visitor, 'owner'].includes(visitor)) {
            return route.fulfill({ status: 404, json: { status: 404, code: 'STATE_NOT_FOUND', message: 'Not found.' } });
        }
        if (request.method() !== 'DELETE') return route.fulfill({ body: file.body, contentType: file.contentType });
        files.delete(pathname);
        return route.fulfill({ status: 204 });
    });
}

// Makes a browser context one visitor of the served page; every problem it meets goes to `report`.
async function enter(context, site, visitor, report) {
    const value = visitor === 'owner' ? 'owner' : `v:${visitor}`;
    await context.addCookies([{ name: COOKIE, value, url: site.url, httpOnly: true, sameSite: 'Strict' }]);
    context.on('weberror', (e) => report(`page error: ${e.error().stack ?? e.error()}`));
    context.on('console', (message) => {
        const { url } = message.location();
        // Reading an entry that is not there yet is a normal 404 of Page data.
        const absent = url.startsWith(`${site.url}_bp/state/v1/`) && message.text().includes('status of 404');
        if (message.type() === 'error' && !absent) report(`console error: ${message.text()} (${url})`);
    });
    await context.route('**/*', async (route) => {
        const url = route.request().url();
        if (url.startsWith(site.url) || url === site.framedUrl) return route.continue();
        if (PUBLIC.test(url)) {
            const body = await publicScript(url);
            return route.fulfill({ body, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } });
        }
        report(`outside request: ${route.request().method()} ${url}`);
        return route.abort('blockedbyclient');
    });
    if (site.fileLists.length) await answerFiles(context, site);
}

async function leave(context) {
    await context.unrouteAll({ behavior: 'ignoreErrors' });
    await context.close();
}

// Gives the first `times` requests to `answer`, the others go on. Counted by hand: Playwright's { times } counts other methods too.
function meet(page, url, { method, times = Infinity }, answer) {
    return page.route(url, (route) => {
        if (times <= 0 || (method && route.request().method() !== method)) return route.fallback();
        times -= 1;
        return answer(route);
    });
}

// Runs in the page: what a browser that blocks site data does to localStorage, sessionStorage and navigator.locks.
function blockSiteData() {
    const denied = () => new DOMException('Access is denied for this document.', 'SecurityError');
    for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(window, name, { get() { throw denied(); } });
    // Chromium's first refusal comes some milliseconds later. A standing page.clock does not stop this task.
    LockManager.prototype.request = () => scheduler.postTask(() => { throw denied(); }, { delay: 10 });
}

const removeButton = (row) => row.getByRole('button', { name: /^(Remove|Sure\?)/ });

// The four rows of width, theme and way of acting: `touch` on a phone, `keys` on a desktop.
export const matrix = (touch, keys) => [[375, touch], [1280, keys]]
    .flatMap(([width, act]) => ['light', 'dark'].map((theme) => ({ width, theme, act })));

// Texts of the `selector` elements under the notice at the top. Open the page with reducedMotion: the notice stands still at once.
export const covered = (page, selector) => page.locator('#status.show').evaluate((status, what) => {
    const notice = status.getBoundingClientRect();
    return [...document.querySelectorAll(what)].filter((el) => {
        const { left, right, top, bottom, width } = el.getBoundingClientRect();
        return width && left < notice.right && right > notice.left && top < notice.bottom && bottom > notice.top;
    }).map((el) => el.textContent);
}, selector);

// The generated footer has no manual step: every link lies in sight and under no other element, nothing is wider than the page.
async function checkFooter(page, slug) {
    const facts = () => page.evaluate(() => {
        const nav = document.getElementById('bp-links');
        if (!nav) return 'no footer';
        const scrolled = [];
        for (let el = nav; el; el = el.parentElement) scrolled.push([el, el.scrollTop]);
        nav.scrollIntoView({ block: 'center', behavior: 'instant' });
        const links = [...nav.querySelectorAll('a')];
        const hidden = links.filter((a) => {
            const { left, right, top, bottom } = a.getBoundingClientRect();
            const inSight = left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight;
            return !inSight || !a.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2))
                || !a.checkVisibility({ opacityProperty: true, visibilityProperty: true });
        }).map((a) => a.textContent);
        for (const [el, top] of scrolled) el.scrollTo({ top, behavior: 'instant' });
        const github = links.map((a) => a.href).filter((href) => href.startsWith('https://github.com/'));
        return { links: links.length, hidden, tooWide: document.documentElement.scrollWidth > innerWidth, github };
    });
    const readme = `${REPO}/blob/main/templates/${slug}/README.md`;
    await expect.poll(facts, 'generated footer').toEqual({ links: 7, hidden: [], tooWide: false, github: [readme, `${readme}#make-it-with-yasna`] });
}

export const test = base.extend({
    launchOptions: [{ args: ARGS }, { option: true, scope: 'worker' }],
    // test.use({ demo: true }) serves the page with the settings of demo.json.
    demo: [false, { option: true }],
    app: async ({ browser, demo }, use, testInfo) => {
        const site = await serve(basename(dirname(testInfo.file)), demo);
        const problems = [], expected = [], contexts = [];
        // Page -> names its pictures may have; the last one opened comes last.
        const pictures = new Map();
        const app = {
            // A new browser of this visitor, resolves to its page. framed: the template is in page.frameLocator('iframe').
            // now: the time its clock shows when the page opens; page.clock moves it on.
            async open({ visitor = 'ada', framed = false, width = 1280, theme = 'light', reducedMotion = false, now } = {}) {
                const phone = width < 768;
                const context = await browser.newContext({
                    viewport: { width, height: phone ? 812 : 800 }, hasTouch: phone, colorScheme: theme,
                    reducedMotion: reducedMotion ? 'reduce' : 'no-preference', locale: 'en-US', timezoneId: 'UTC',
                });
                contexts.push(context);
                await enter(context, site, visitor, (problem) => problems.push(problem));
                const page = await context.newPage();
                pictures.set(page, (framed ? ['framed'] : ['start', 'done', 'error', 'author']).map((moment) => `${width}-${theme}-${moment}`));
                if (now !== undefined) await page.clock.install({ time: now });
                await page.goto(framed ? site.framedUrl : site.url);
                if (!framed) await checkFooter(page, site.slug);
                return page;
            },
            visitor: (name, options) => app.open({ ...options, visitor: name }),
            owner: (options) => app.open({ ...options, visitor: 'owner' }),
            // What the server holds now: [{ id, key, value, visitor, version, createdAt, updatedAt }], oldest first.
            entries: (list) => site.dev.data.list(list),
            // Messages the page's server code sent to its author.
            notices: () => site.dev.notices(),
            // Console or page error this test causes on purpose; it must come, any other one and any outside request fails the test.
            expectError: (pattern) => { expected.push(pattern); },
            // Opens `page` again as a copy that cannot save: 404 = published without Page data.
            async withoutPageData(page) {
                await page.route('**/_bp/state/v1', (route) => route.fulfill({ status: 404, json: { status: 404, message: 'Not available.' } }));
                app.expectError(/status of 404/);
                await page.reload();
            },
            // The same copy in a browser that blocks site data: storage and locks are refused too.
            async withoutStorage(page) {
                await page.addInitScript(blockSiteData);
                await app.withoutPageData(page);
            },
            // Opens `page` again in a browser that blocks cookies, so all site data: reading works, every write is turned down.
            async withoutCookies(page) {
                await page.addInitScript(blockSiteData);
                await page.route('**/_bp/state/v1/**', (route) => (route.request().method() === 'GET' ? route.fallback()
                    : route.fulfill({ status: 403, json: { status: 403, code: 'STATE_COOKIE_REQUIRED', message: 'Not available.' } })));
                app.expectError(/status of 403/);
                await page.reload();
            },
            // Opens `page` again as its author edited it: `change` gets the text of the JSON block `id` and returns the new one.
            async edited(page, id, change) {
                const block = new RegExp(`(?<=<script type="application/json" id="${id}">)[^]*?(?=</script>)`);
                await page.route(page.url(), async (route) => {
                    const html = await (await route.fetch()).text();
                    await route.fulfill({ contentType: 'text/html', body: html.replace(block, (text) => change(text)) });
                });
                await page.reload();
            },
            // Another tab of the same visitor, on the same address.
            async tab(page) {
                const tab = await page.context().newPage();
                await tab.goto(page.url());
                return tab;
            },
            // The server turns down the next `times` requests to `url` (only `method`, when given); json: { message, code } = its reason.
            async refuse(page, url, { status = 503, times = 1, method, headers, json } = {}) {
                app.expectError(new RegExp(`status of ${status}`));
                await meet(page, url, { method, times }, (route) => route.fulfill({ status, headers, json: json && { status, ...json } }));
            },
            // Requests to `url` wait until the returned function is called; answer: true = the server did its work, only its answer waits.
            async hold(page, url, { method, times, answer = false } = {}) {
                const { promise, resolve } = Promise.withResolvers();
                let released = false;
                await meet(page, url, { method, times }, async (route) => {
                    const response = answer && !released && await route.fetch();
                    await promise;
                    return response ? route.fulfill({ response }) : route.fallback();
                });
                return () => { released = true; resolve(); };
            },
            // The server does what the next `times` requests ask for, but the connection breaks before its answer arrives.
            async lose(page, url, { method, times = 1 } = {}) {
                app.expectError(/ERR_CONNECTION_RESET/);
                await meet(page, url, { method, times }, (route) => route.fetch().then(() => route.abort('connectionreset')));
            },
            // The author removes a row of the list: Remove asks "Sure?", which counts half a second later. Needs a page opened with `now`.
            async removeRow(page, row) {
                await page.clock.fastForward(500); // Rows that have just moved take no press for half a second.
                await removeButton(row).click();
                await page.clock.fastForward(500);
                await row.getByRole('button', { name: /^Sure\?/ }).click();
            },
            // Nothing goes yet: a double press only asks, for 4 seconds, and without a connection the reason stands in the row.
            async nearlyRemoveRow(page, row, reason = "Couldn't reach BrewPage. Check your connection and try again.") {
                const button = removeButton(row);
                await page.clock.fastForward(500);
                await button.dblclick();
                await expect(button, 'button after a double press').toHaveText('Sure?');
                await page.clock.fastForward(4_000);
                await expect(button, 'button after 4 seconds').toHaveText('Remove');
                app.expectError(/ERR_INTERNET_DISCONNECTED/);
                await page.context().setOffline(true);
                await app.removeRow(page, row);
                await expect(row.getByText(reason), 'reason in the row').toBeInViewport({ ratio: 1 });
                await page.context().setOffline(false);
            },
            // Picture of the page opened last, or of `page`. Saved only when SHOTS_DIR is set.
            async shot(name, page = [...pictures.keys()].at(-1)) {
                const names = pictures.get(page);
                if (!names.includes(name)) throw new Error(`shot "${name}" does not fit this page: ${names.join(', ')}`);
                if (!process.env.SHOTS_DIR) return;
                const path = resolve(process.env.SHOTS_DIR, site.slug, `${name}.png`);
                await page.screenshot({ path, fullPage: true, animations: 'disabled' });
            },
        };
        try {
            await use(app);
        } finally {
            await Promise.all(contexts.map(leave));
            await site.close();
        }
        const surprises = problems.filter((problem) => OUTSIDE.test(problem) || !expected.some((pattern) => problem.match(pattern)));
        const missing = expected.filter((pattern) => !problems.some((problem) => problem.match(pattern)));
        expect({ surprises, missing }, 'errors of the page, requests to outside hosts, expected errors that never came').toEqual({ surprises: [], missing: [] });
    },
});

if (import.meta.main) {
    const slug = process.argv[2];
    if (!slug || !has(`templates/${slug}/index.html`)) {
        console.error('usage: node tests/fixtures.js <slug>');
        process.exit(2);
    }
    const site = await serve(slug);
    const profile = mkdtempSync(join(tmpdir(), 'brewpage-templates-'));
    const context = await chromium.launchPersistentContext(profile, {
        args: [...ARGS, '--remote-debugging-port=0'], handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false,
    });
    const stop = async () => {
        await leave(context);
        await site.close();
        rmSync(profile, { recursive: true, force: true });
    };
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, stop);
    await enter(context, site, 'ada', console.log);
    // The switch only changes the cookie; another person's browser also holds nothing the page stored.
    await context.route('**/_bp/dev/api/as', async (route) => {
        const frames = context.pages().flatMap((page) => page.frames()).filter((frame) => frame.url().startsWith(site.url));
        await Promise.all(frames.map((frame) => frame.evaluate(() => { localStorage.clear(); sessionStorage.clear(); })));
        await route.continue();
    });
    await context.pages()[0].goto(site.url);
    const [port] = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n');
    console.log(`Page      ${site.url}\nFramed    ${site.framedUrl}\nVisitor   ${site.url}_bp/dev/ switches it`);
    console.log(`Browser   http://127.0.0.1:${port} (remote debugging)\nCtrl+C ends both.`);
}
