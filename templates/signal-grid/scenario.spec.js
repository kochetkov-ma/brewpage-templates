import { expect, matrix, test } from '../../tests/fixtures.js';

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
const byTouch = (control) => control.tap();
const byKeyboard = (control) => control.press('Enter');

// Remove asks first: the second press counts half a second later.
async function removeRow(page, row) {
    await row.getByRole('button', { name: 'Remove' }).click();
    await page.clock.runFor(500);
    await row.getByRole('button', { name: 'Sure?' }).click();
}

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

        // WHEN the visitor plays again, THEN a board picked by the clock is laid, and the keyboard is on it
        await act(replay(page));
        await lit(page, '2378');
        await expect(tile(page, 1), 'first tile of the new board').toBeFocused();
        expect(moves(app), 'stored moves').toEqual(['tile-1', 'tile-5', 'tile-9', 'again', 'tile-4', 'tile-6']);
        // WHEN that board is solved as well and the clock would pick the same two tiles, THEN the next board is still another one
        for (const n of [3, 5, 7, 4, 6]) await act(tile(page, n));
        await lit(page, '123456789');
        await page.clock.runFor(6000);
        await act(replay(page));
        await lit(page, '234');
    });
}

test('two visitors play on one board, the author removes a move', async ({ app }) => {
    // GIVEN Ada and Ben have the page open
    const phone = { width: 375, theme: 'light' };
    const ada = await open(app, { ...phone, visitor: 'ada' });
    const ben = await open(app, { ...phone, visitor: 'ben' });
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    // WHEN one taps, THEN he sees the result at once, the other one at the next look: the same tile twice is undone, all nine lit is a win
    const taps = [[ada, ben, 1, '13678'], [ben, ada, 1, '234678'], [ada, ben, 1, '13678'], [ben, ada, 5, '123457'], [ada, ben, 9, '123456789']];
    for (const [from, to, n, numbers] of taps) {
        await tile(from, n).tap();
        await lit(from, numbers);
        await later(to);
        await lit(to, numbers);
    }
    await later(ada);
    for (const page of [ada, ben]) await says(page, 'All nine lit. Your team won!');
    // WHEN Ada starts a new round, THEN Ben gets it too
    await replay(ada).tap();
    await lit(ada, '1235689');
    await later(ben);
    await lit(ben, '1235689');
    // WHEN the author opens the page, THEN every move is listed, the newest first
    const author = await open(app, { ...phone, visitor: 'owner' });
    const rows = author.locator('#owner-list li'), names = rows.locator('span'), top = rows.first().getByRole('button');
    const listed = ['Tile 2', 'Tile 1', 'Play again', 'Tile 9', 'Tile 5', 'Tile 1'];
    const list = (list) => expect(names, 'all moves').toHaveText(list.map((move) => new RegExp(`^${move}visitor \\w{6} · `)));
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await list(listed);
    await app.shot('375-light-author');
    // WHEN he presses Remove twice, quickly, THEN it only asks, and the question goes away again
    await author.clock.runFor(500);
    await top.dblclick();
    await expect(top, 'question after a double press').toHaveText('Sure?');
    await author.clock.runFor(4000);
    await expect(top, 'button after 4 seconds').toHaveText('Remove');
    expect(moves(app).length, 'stored moves').toBe(6);
    // WHEN Ben taps and takes it back, THEN the list follows both and the focus stays on its row
    await tile(ben, 3).tap();
    await lit(ben, '1589');
    await later(author);
    await list(['Tile 3', ...listed]);
    await expect(rows.nth(1).getByRole('button'), 'Remove of the same move').toBeFocused();
    await tile(ben, 3).tap();
    await lit(ben, '1235689');
    await later(author);
    await list(listed);
    await author.clock.runFor(500);
    await author.clock.resume();
    // WHEN he confirms without a connection, THEN the reason stands in the row that was pressed
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.context().setOffline(true);
    await removeRow(author, rows.first());
    await expect(rows.first().getByText("Could not remove this move. Couldn't reach BrewPage."), 'reason in the row').toBeInViewport({ ratio: 1 });
    await author.context().setOffline(false);
    // WHEN he confirms half a second after the first press, THEN exactly that move is gone and its tiles turn back for everybody
    await removeRow(author, rows.first());
    await list(listed.slice(1));
    await expect(rows.first().getByText('Tile 2 removed. The board changed for everyone.'), 'answer to Remove').toBeInViewport({ ratio: 1 });
    await expect(top, 'the next Remove').toBeFocused();
    await lit(author, '689');
    await later(ben);
    await lit(ben, '689');
    expect(moves(app), 'stored moves').toEqual(['tile-1', 'tile-5', 'tile-9', 'again', 'tile-1']);
});

test('two thumbs at once count both, a finger that scrolls the page plays nothing', async ({ app }) => {
    const page = await open(app, { width: 375 });
    await page.setViewportSize({ width: 375, height: 500 });
    // WHEN both thumbs hit two tiles at once, THEN both crosses turn
    await fingers(page, [tile(page, 1), tile(page, 9)]);
    await lit(page, '1379');
    // WHEN one finger and then a key press a tile each, THEN each counts once
    await byTouch(tile(page, 2));
    await lit(page, '2579');
    await byKeyboard(tile(page, 4));
    await lit(page, '1249');
    // WHEN a finger that starts on a tile scrolls the page, THEN that tile stays as it was
    await fingers(page, [tile(page, 5)], 40, 80);
    await expect.poll(() => page.evaluate(() => scrollY > 0), 'the page scrolled').toBe(true);
    await byKeyboard(tile(page, 2));
    await lit(page, '3459');
    expect(moves(app), 'stored moves').toEqual(['tile-1', 'tile-9', 'tile-4']);
});

test('a refused move leaves the board as it was', async ({ app }) => {
    const page = await open(app, { width: 375 });
    // WHEN a human check cannot run (status 429 too) or the server is busy, THEN the line under the board says so at once
    const check = [429, { code: 'STATE_CHALLENGE' }, "The check couldn't load, so this wasn't saved. Reload the page and try again."];
    for (const [status, json, reason] of [check, [503, { message: 'The server is busy.' }, 'The server is busy.']]) {
        await page.route('**/moves/tile-2', (route) => (route.request().method() === 'PUT' ? route.fulfill({ status, json }) : route.fallback()));
        app.expectError(new RegExp(`status of ${status}`));
        await tile(page, 2).tap();
        await says(page, `Your tap did not count. Tap again. ${reason}`);
        await ready(page);
        await lit(page, '234678');
        await page.unroute('**/moves/tile-2');
    }
    await app.shot('375-light-error');
    await tile(page, 2).tap();
    await lit(page, '145678');
    // WHEN the server takes no more moves for a moment, THEN the next tap waits and counts then
    const json = { status: 429, code: 'STATE_RATE_LIMITED', message: 'Too much at once. Try again in a moment.' };
    await page.route('**/moves/tile-5', (route) => route.fulfill({ status: 429, headers: { 'retry-after': '2' }, json }), { times: 1 });
    await Promise.all([page.waitForResponse((response) => response.status() === 429), tile(page, 5).tap()]);
    await lit(page, '145678');
    await page.clock.runFor(2000);
    await lit(page, '127');
    await says(page, '');
    expect(moves(app), 'stored moves').toEqual(['tile-2', 'tile-5']);
    // WHEN the connection drops under a tap, THEN the reason stands under the board and goes once the page is back
    await page.clock.resume();
    app.expectError(/ERR_FAILED/);
    await page.route('**/_bp/state/v1/**', (route) => route.abort());
    await tile(page, 1).tap();
    await says(page, "Your tap may not have counted. Check the board. Couldn't reach BrewPage. Check your connection and try again.");
    await page.unroute('**/_bp/state/v1/**');
    await page.getByRole('button', { name: 'Reconnect' }).tap();
    await ready(page);
    await says(page, 'Your tap did not count. Tap again.');
});

test('an own move stays on the board while the server still sends older totals', async ({ app }) => {
    // GIVEN a server that sends what it counted up to 3 seconds ago (`kept`), as the live one does
    const page = await open(app, { width: 375 });
    let counted = null, kept = null;
    await page.route('**/_stats*', async (route) => {
        counted = await (await route.fetch()).json();
        await route.fulfill({ json: kept ?? counted });
    });
    await page.reload();
    await ready(page);
    // WHEN it counts just before a tap, THEN the next look does not turn the tap back, nor does a reload
    await page.clock.runFor(3000);
    kept = counted;
    await tile(page, 1).tap();
    await expect(page.locator('#connection'), 'connection').toHaveText('Move sent');
    await page.clock.runFor(2000);
    await ready(page);
    await lit(page, '13678');
    await page.reload();
    await ready(page);
    await lit(page, '13678');
    // WHEN a tap counts but its answer is lost on the way, THEN the board holds it all the same
    app.expectError(/ERR_FAILED/);
    await page.route('**/moves/tile-5', (route) => (route.request().method() === 'GET' ? route.fallback() : route.fetch().finally(() => route.abort())));
    await page.clock.resume();
    await tile(page, 5).tap();
    await lit(page, '123457');
    await says(page, '');
});

test('who loses the network catches up; the line under the board says who undid nine lit tiles, or a new round', async ({ app }) => {
    const ada = await open(app, { width: 375, visitor: 'ada' });
    const ben = await open(app, { width: 375, visitor: 'ben' });
    await ada.context().setOffline(true);
    await expect(ada.locator('#connection'), 'connection').toHaveText('Offline · board paused');
    await tile(ben, 1).tap();
    await lit(ben, '13678');
    await ada.context().setOffline(false);
    await ready(ada);
    await lit(ada, '13678');
    // WHEN Ada lights all nine while a tap of Ben is on its way, THEN one more tap of hers is held and his counts; he takes it back, both win
    for (const n of [5, 9]) await tile(ada, n).tap();
    await tile(ada, 3).tap({ force: true });
    await says(ada, 'All nine lit! Checking the board…');
    await tile(ben, 2).tap();
    await lit(ben, '25678');
    await later(ada);
    await says(ada, 'Somebody else changed the board. Light all nine again.');
    await tile(ben, 2).tap();
    await expect.poll(() => moves(app), 'stored moves').toEqual(['tile-1', 'tile-5', 'tile-9']);
    await later(ada);
    await later(ben);
    await later(ben);
    // WHEN both press Play again at the same moment, THEN the two rounds undo each other, both read why, and one more press helps
    for (const page of [ada, ben]) {
        await says(page, 'All nine lit. Your team won!');
        await replay(page).tap();
        await lit(page, '1245789');
    }
    for (const page of [ada, ben]) {
        await later(page);
        await says(page, 'Somebody else pressed Play again too. Press it once more.');
    }
    await replay(ada).tap();
    await lit(ada, '1235689');
});

test('works inside a frame on another page; a copy without Page data says so and can be played alone', async ({ app }) => {
    const framed = await open(app, { width: 375, framed: true }), grid = framed.frameLocator('iframe');
    await app.shot('375-light-framed');
    await tile(grid, 9).tap();
    await lit(grid, '23479');
    expect(moves(app), 'stored moves').toEqual(['tile-9']);

    const page = await open(app, { width: 375 });
    const line = (text) => expect(page.locator('#hint'), 'line under the board').toHaveText(`${text} Here you play alone and nothing is saved.`);
    // WHEN Page data fails once, THEN the page simply works; twice or for good, THEN the line under the board says which
    let failures = 1;
    app.expectError(/status of 503/);
    await page.route('**/_bp/state/v1', (route) => (failures-- > 0 ? route.fulfill({ status: 503 }) : route.fallback()));
    await page.clock.resume();
    await page.reload();
    await ready(page);
    failures = 2;
    await page.reload();
    await line('The shared board is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await line('This copy has no shared board.');
    await expect(page.locator('#privacy'), 'line about saving').toBeHidden();
    for (const n of [1, 5, 9]) await tile(page, n).tap();
    await says(page, 'All nine lit. You won!');
});
