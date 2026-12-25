import { expect, matrix, test } from '../../tests/fixtures.js';

const PHONE = { width: 375 };

// `page` below is a page or the frame around it: both find elements the same way.
const tile = (page, n) => page.getByRole('button', { name: `Tile ${n}`, exact: true });
const replay = (page) => page.getByRole('button', { name: 'Play again' });
const moves = (app) => app.entries('moves').map((entry) => entry.value.marker);
const lit = (page, numbers) => expect(page.locator('#board [aria-pressed="true"]'), 'lit tiles').toHaveText([...numbers]);
const says = (page, text) => expect(page.locator('#notice'), 'notice').toHaveText(text);

// Tiles stay disabled until everybody's moves are read, so "enabled" means the page is ready.
async function ready(page) {
    await expect(tile(page, 2), 'page is ready').toBeEnabled();
    await expect(page.locator('#connection'), 'connection').toHaveText('Board updated');
}

// The page reads everybody's moves every 5 seconds. Here its clock stands still, and `later` turns it.
async function open(app, options) {
    const page = await app.open({ ...options, now: 0 });
    await page.clock.pauseAt(60_000).then(() => page.reload());
    await ready(options.framed ? page.frameLocator('iframe') : page);
    return page;
}
const later = (page) => page.clock.runFor(5000);
// Another tab comes to the front, or this one is back.
const hide = (page, hidden) => page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { value, configurable: true }).dispatchEvent(new Event('visibilitychange'));
}, hidden);
const byTouch = (control) => control.tap();
const byKeyboard = (control) => control.press('Enter');

// Fingers land one after the other, move up together and lift at once. tap() lifts one finger before the next lands.
async function fingers(page, controls, ...up) {
    const session = await page.context().newCDPSession(page), boxes = await Promise.all(controls.map((control) => control.boundingBox()));
    const points = (by) => boxes.map((box, id) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 - by, id }));
    const steps = [...boxes.map((_, n) => ['touchStart', points(0).slice(0, n + 1)]), ...up.map((by) => ['touchMove', points(by)]), ['touchEnd', []]];
    for (const [type, touchPoints] of steps) await session.send('Input.dispatchTouchEvent', { type, touchPoints });
}

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: three taps light all nine tiles, a reload keeps them, a new round starts`, async ({ app }) => {
        // GIVEN a new board
        const page = await open(app, { width, theme });
        await lit(page, '234678');
        await expect(page.locator('#progress'), 'progress').toHaveText('6 of 9 lit');
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor taps a tile, THEN it flips together with its neighbors
        for (const [n, numbers] of [[1, '13678'], [5, '123457'], [9, '123456789']]) {
            await act(tile(page, n));
            await lit(page, numbers);
        }

        // THEN the win counts once the shared board agrees, also after a reload
        await says(page, 'All nine lit! Checking the board…');
        await later(page);
        await says(page, 'All nine lit. Your team won!');
        await expect(replay(page), 'next step after the win').toBeFocused();
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await says(page, 'All nine lit. Your team won!');

        // WHEN the visitor plays again, THEN a new board is laid
        await act(replay(page));
        await lit(page, '2378');
        expect(moves(app), 'stored moves').toEqual(['tile-1', 'tile-5', 'tile-9', 'again', 'tile-4', 'tile-6']);
    });
}

test('two visitors play on one board, the author removes a move', async ({ app }) => {
    // GIVEN Ada and Ben have the page open
    const ada = await open(app, { ...PHONE, visitor: 'ada' }), ben = await open(app, { ...PHONE, visitor: 'ben' });
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN one taps, THEN the other one sees it at the next look, and all nine lit is a win for both
    for (const [from, to, n, numbers] of [[ben, ada, 1, '13678'], [ada, ben, 5, '123457'], [ben, ada, 9, '123456789']]) {
        await tile(from, n).tap();
        await lit(from, numbers);
        await later(to);
        await lit(to, numbers);
    }
    for (const page of [ada, ben]) {
        await later(page);
        await says(page, 'All nine lit. Your team won!');
    }

    // WHEN Ada starts a new round, THEN Ben gets it too; her tile 1 undoes his
    await replay(ada).tap();
    await lit(ada, '1235689');
    await later(ben);
    await lit(ben, '1235689');

    // WHEN the author opens the page, THEN every move is listed, the newest first
    const author = await open(app, { ...PHONE, visitor: 'owner' }), rows = author.locator('#owner-list li');
    const listed = ['Tile 2', 'Tile 1', 'Play again', 'Tile 9', 'Tile 5', 'Tile 1'].map((move) => new RegExp(`^${move}visitor \\w{6} · `));
    await expect(rows, 'all moves').toHaveText(listed);
    await app.shot('375-light-author');

    // WHEN he removes the newest one, after a slip and a lost connection, THEN exactly that move is gone and its tiles turn back for everybody
    await author.clock.resume();
    await app.nearlyRemoveRow(author, rows.first(), "Could not remove this move. Couldn't reach BrewPage. Check your connection and try again.");
    await app.removeRow(author, rows.first());
    await expect(rows, 'moves left').toHaveText(listed.slice(1));
    await expect(rows.first().getByText('Tile 2 removed. The board changed for everyone.'), 'answer to Remove').toBeInViewport({ ratio: 1 });
    expect(moves(app), 'stored moves').toEqual(['tile-1', 'tile-5', 'tile-9', 'again', 'tile-1']);
    await later(ben);
    for (const page of [author, ben]) await lit(page, '689');

    // WHEN Ben taps again while Ada's tab is hidden, THEN her board waits and catches up as soon as she is back
    await hide(ada, true);
    await expect(ada.locator('#connection'), 'connection').toHaveText('Board paused');
    await tile(ben, 3).tap();
    await lit(ben, '2389');
    await later(ada);
    await hide(ada, false);
    await ready(ada);
    await lit(ada, '2389');

    // THEN the author's list follows and the focus stays on the same Remove
    await later(author);
    await expect(rows, 'all moves').toHaveText([/^Tile 3/, ...listed.slice(1)]);
    await expect(rows.nth(1).getByRole('button'), 'Remove of the same move').toBeFocused();
});

test('two thumbs at once count both, a finger that scrolls the page plays nothing', async ({ app }) => {
    const page = await open(app, PHONE);
    await page.setViewportSize({ width: 375, height: 500 });

    // WHEN both thumbs hit two tiles at once, THEN both crosses turn
    await fingers(page, [tile(page, 1), tile(page, 9)]);
    await lit(page, '1379');

    // WHEN a finger that starts on a tile scrolls the page, THEN that tile stays as it was and the next tap counts
    await fingers(page, [tile(page, 5)], 40, 80);
    await expect.poll(() => page.evaluate(() => scrollY > 0), 'the page scrolled').toBe(true);
    await tile(page, 2).tap();
    await lit(page, '2579');
    expect(moves(app), 'stored moves').toEqual(['tile-1', 'tile-9', 'tile-2']);
});

test('a refused move leaves the board as it was, a lost answer does not lose the move', async ({ app }) => {
    const page = await open(app, PHONE);

    // WHEN a human check cannot run (status 429 too) or the server is busy, THEN the line under the board says so at once
    const check = [429, { code: 'STATE_CHALLENGE' }, "The check couldn't load, so this wasn't saved. Reload the page and try again."];
    for (const [status, json, reason] of [check, [503, { message: 'The server is busy.' }, 'The server is busy.']]) {
        await app.refuse(page, '**/moves/tile-2', { method: 'PUT', status, json });
        await tile(page, 2).tap();
        await says(page, `Your tap did not count. Tap again. ${reason}`);
        await ready(page);
        await lit(page, '234678');
    }
    await app.shot('375-light-error');

    // WHEN the server takes no more moves for a moment, THEN the tap waits and counts then
    const json = { code: 'STATE_RATE_LIMITED', message: 'Too much at once. Try again in a moment.' };
    await app.refuse(page, '**/moves/tile-5', { status: 429, headers: { 'retry-after': '2' }, json });
    await Promise.all([page.waitForResponse((response) => response.status() === 429), tile(page, 5).tap()]);
    await lit(page, '234678');
    await page.clock.runFor(2000);
    await lit(page, '357');
    await says(page, '');

    // WHEN the connection drops under a tap, THEN the reason stands under the board, and once the page is back, whether the tap counted
    await page.clock.resume();
    app.expectError(/ERR_FAILED/);
    await page.route('**/_bp/state/v1/**', (route) => route.abort());
    await tile(page, 1).tap();
    await says(page, "Your tap may not have counted. Check the board. Couldn't reach BrewPage. Check your connection and try again.");
    await page.unroute('**/_bp/state/v1/**');
    await page.getByRole('button', { name: 'Reconnect' }).tap();
    await ready(page);
    await says(page, 'Your tap did not count. Tap again.');

    // WHEN a tap counts but its answer is lost on the way, THEN the board holds it all the same
    await app.lose(page, '**/moves/tile-9', { method: 'PUT', times: 2 });
    await tile(page, 9).tap();
    await lit(page, '356789');
    await says(page, '');
    expect(moves(app), 'stored moves').toEqual(['tile-5', 'tile-9']);
});

test('a browser that blocks cookies: every tap says what counting needs, the board stays as it was', async ({ app }) => {
    const page = await app.open(PHONE);
    await app.withoutCookies(page);
    for (const n of [1, 5]) {
        await ready(page);
        await tile(page, n).tap();
        await says(page, 'Your tap did not count. Tap again. Saving needs cookies. Allow cookies for this page, then reload.');
        await lit(page, '234678');
    }
});

test('an own move stays on the board while the server still sends older totals', async ({ app }) => {
    // GIVEN a server that sends what it counted up to 3 seconds ago (`kept`), as the live one does
    const page = await open(app, PHONE);
    let counted = null, kept = null;
    await page.route('**/_stats*', async (route) => {
        counted = await (await route.fetch()).json();
        await route.fulfill({ json: kept ?? counted });
    });
    await page.reload();
    await ready(page);

    // WHEN it counts just before a tap, THEN the next look does not turn the tap back
    await page.clock.runFor(3000);
    kept = counted;
    await tile(page, 1).tap();
    await expect(page.locator('#connection'), 'connection').toHaveText('Move sent');
    await page.clock.runFor(2000);
    await ready(page);
    await lit(page, '13678');
});

test('who loses the network catches up; a tap that crosses nine lit tiles is no win', async ({ app }) => {
    // WHEN Ada is offline while Ben taps, THEN her board waits and catches up
    const ada = await open(app, { ...PHONE, visitor: 'ada' }), ben = await open(app, { ...PHONE, visitor: 'ben' });
    await ada.context().setOffline(true);
    await expect(ada.locator('#connection'), 'connection').toHaveText('Offline · board paused');
    await tile(ben, 1).tap();
    await lit(ben, '13678');
    await ada.context().setOffline(false);
    await ready(ada);
    await lit(ada, '13678');

    // WHEN Ada lights all nine while a tap of Ben is on its way, THEN she reads that it was not the win; he takes it back and both win
    for (const n of [5, 9]) await tile(ada, n).tap();
    await says(ada, 'All nine lit! Checking the board…');
    await tile(ben, 2).tap();
    await lit(ben, '25678');
    await later(ada);
    await says(ada, 'Somebody else changed the board. Light all nine again.');
    await tile(ben, 2).tap();
    await expect.poll(() => moves(app), 'stored moves').toEqual(['tile-1', 'tile-5', 'tile-9']);
    for (const page of [ada, ben, ben]) await later(page);
    for (const page of [ada, ben]) await says(page, 'All nine lit. Your team won!');
});

test('works inside a frame on another page; a copy without Page data says so and can be played alone', async ({ app }) => {
    const framed = await open(app, { ...PHONE, framed: true }), grid = framed.frameLocator('iframe');
    await app.shot('375-light-framed');
    await tile(grid, 9).tap();
    await lit(grid, '23479');
    expect(moves(app), 'stored moves').toEqual(['tile-9']);

    // WHEN Page data fails once, THEN the page simply works; for longer or for good, THEN the line under the board says which
    const page = await open(app, PHONE), hint = page.locator('#hint'), alone = 'Here you play alone and nothing is saved.';
    await page.clock.resume();
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await ready(page);
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await expect(hint, 'short failure').toHaveText(`The shared board is not available right now. Reload the page or try again later. ${alone}`);
    await app.withoutPageData(page);
    await expect(hint, 'no saving at all').toHaveText(`This copy has no shared board. ${alone}`);
    await expect(page.locator('#privacy'), 'line about saving').toBeHidden();
    for (const n of [1, 5, 9]) await tile(page, n).tap();
    await says(page, 'All nine lit. You won!');
});
