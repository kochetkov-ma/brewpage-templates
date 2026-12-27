import { expect, matrix, test } from '../../tests/fixtures.js';

const PHONE = { width: 375 };
const SAVE = '**/saves/slot1';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name });
const tile = (page, n) => button(page, new RegExp(`^Tile ${n},`));
const results = (app) => app.entries('saves').map(({ value: { matched, moves, best } }) => [matched.length, moves, best]);
const says = (page, text) => expect(page.locator('#outcome'), 'line under the tiles').toHaveText(text);
const saved = (page, text = 'Game saved.') => expect(page.locator('#saved'), 'saving').toHaveText(text);
// What a screen reader speaks: the game's line, then the saving line only when the player must know.
const announces = (page, ...texts) => expect(page.locator('.turn [role=status]'), 'spoken lines').toHaveText(texts);
const score = (page, moves, left, best = '') => expect(page.locator('.score > span'), 'moves, pairs left, best').toHaveText([moves, left, best]);

// Tiles stay disabled until a saved game is loaded, so "enabled" means the page is ready.
async function ready(page, text) {
    await expect(tile(page, 12), 'page is ready').toBeEnabled();
    await says(page, text);
}

// Without chance every shuffle lays the two tiles of a pair six places apart: 1 and 7, 2 and 8, up to 6 and 12.
async function open(app, options) {
    const page = await app.open(options);
    await page.addInitScript(() => { Math.random = () => 0; });
    await page.reload();
    await ready(options.framed ? page.frameLocator('iframe') : page, 'Pick any tile to start.');
    return page;
}

const byTouch = (control) => control.tap();
const byKeyboard = (control) => control.press('Enter');
async function pairs(page, list, act = byTouch) {
    for (const n of list) for (const place of [n, n + 6]) await act(tile(page, place));
}

// Fingers land one after the other, move up together and lift at once. tap() lifts one finger before the next lands.
async function fingers(page, controls, ...up) {
    const session = await page.context().newCDPSession(page), boxes = await Promise.all(controls.map((control) => control.boundingBox()));
    const points = (by) => boxes.map((box, id) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 - by, id }));
    const steps = [...boxes.map((_, n) => ['touchStart', points(0).slice(0, n + 1)]), ...up.map((by) => ['touchMove', points(by)]), ['touchEnd', []]];
    for (const [type, touchPoints] of steps) await session.send('Input.dispatchTouchEvent', { type, touchPoints });
}

// The visitor leaves and the browser asks whether to: he stays.
const nearlyLeave = (page) => Promise.all([
    page.waitForEvent('dialog').then((dialog) => dialog.dismiss()), page.evaluate(() => { location.reload(); }),
]);

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: finds six pairs with a reload on the way`, async ({ app }) => {
        // GIVEN twelve tiles, face down
        const page = await open(app, { width, theme });
        await score(page, '0 moves', '6 pairs left');
        await app.shot(`${width}-${theme}-start`);

        // WHEN the first two tiles differ and the next two are a pair, THEN each try is a move and the pair stays open
        for (const n of [1, 2]) await act(tile(page, n));
        await says(page, 'Triangle and Star. Try again.');
        await expect(page.locator('.face'), 'open tiles').toHaveCount(0);
        await score(page, '1 move', '6 pairs left');
        await pairs(page, [1], act);
        await says(page, 'Triangle pair!');
        await score(page, '2 moves', '5 pairs left');
        await saved(page);
        await announces(page, 'Triangle pair!', '');

        // WHEN the visitor reloads, THEN the game goes on where it stopped
        await page.reload();
        await ready(page, 'Welcome back. Pick a tile.');
        await score(page, '2 moves', '5 pairs left');
        await expect(tile(page, 7), 'second tile of the pair').toHaveAccessibleName('Tile 7, Triangle, matched');

        // WHEN the other five pairs are found, THEN the result is the first best score
        await pairs(page, [2, 3, 4, 5, 6], act);
        await says(page, 'All six pairs in 7 moves! Best score: 7.');
        await score(page, '7 moves', '0 pairs left', 'Best 7');
        await saved(page);
        await app.shot(`${width}-${theme}-done`);
        expect(results(app), 'stored pairs, moves, best').toEqual([[6, 7, 7]]);
    });
}

test('visitors play games of their own, the author removes one', async ({ app }) => {
    // GIVEN Ada found one pair in one move
    const ada = await open(app, { ...PHONE, visitor: 'ada' });
    await pairs(ada, [1]);
    await score(ada, '1 move', '5 pairs left');
    await saved(ada);

    // WHEN Ben opens the page, THEN he starts from zero and sees nothing of the author's
    const ben = await open(app, { ...PHONE, visitor: 'ben' });
    await score(ben, '0 moves', '6 pairs left');
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await pairs(ben, [1, 2, 3]);
    await score(ben, '3 moves', '3 pairs left');
    await saved(ben);

    // WHEN the author opens the page, THEN every game is listed, the newest first
    const author = await app.owner({ ...PHONE, now: Date.now() }), rows = author.locator('#owner-list li');
    await expect(rows, 'all games').toHaveText([/^Visitor \w{6}3 of 6 pairs · 3 movesRemove$/, /^Visitor \w{6}1 of 6 pairs · 1 moveRemove$/]);

    // WHEN he turns a tile himself, THEN the row of his own game says so
    await tile(author, 1).tap();
    await expect(rows, 'all games').toHaveText([/^You0 of 6 pairs · 0 movesRemove$/, /^Visitor \w{6}3 of 6/, /^Visitor \w{6}1 of 6/]);
    await app.shot('375-light-author');

    // WHEN he removes Ben's game, after a slip and a lost connection, THEN exactly that game goes, and Ben starts anew
    await app.nearlyRemoveRow(author, rows.nth(1));
    await app.removeRow(author, rows.nth(1));
    await expect(rows, 'games left').toHaveText([/^You0 of 6/, /1 of 6 pairs · 1 moveRemove$/]);
    await expect(rows.last().getByRole('button'), 'the next Remove').toBeFocused();
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    expect(results(app), 'stored pairs, moves, best').toEqual([[1, 1, null], [0, 0, null]]);
    await ben.reload();
    await ready(ben, 'Pick any tile to start.');
});

test('an old tab goes on with the newer game, and quick play is saved though the server asks to wait', async ({ app }) => {
    // GIVEN one pair found, the game open in two tabs, and a clock that stands still
    const page = await open(app, { ...PHONE, now: 0 });
    await pairs(page, [1]);
    await saved(page);
    const second = await app.tab(page);
    await ready(second, 'Welcome back. Pick a tile.');
    await page.clock.pauseAt(3_600_000);

    // WHEN the second tab finishes the round while the server takes nothing more, THEN it does not call the game saved, and leaving asks first
    const json = { code: 'STATE_RATE_LIMITED', message: 'Too much at once. Try again in a moment.' };
    await app.refuse(second, SAVE, { method: 'PUT', status: 429, times: Infinity, headers: { 'retry-after': '2' }, json });
    await pairs(second, [2, 3, 4, 5, 6]);
    await says(second, 'All six pairs in 6 moves! Best score: 6.');
    await saved(second, 'Saving…');
    await announces(second, 'All six pairs in 6 moves! Best score: 6.', '');
    expect(results(app), 'stored pairs, moves, best').toEqual([[1, 1, null]]);
    await nearlyLeave(second);

    // WHEN the time the server asked for is over, THEN the whole round is saved without a press and the first tab shows it
    await second.unroute(SAVE);
    await second.clock.runFor(2000);
    await saved(second);
    expect(results(app), 'stored pairs, moves, best').toEqual([[6, 6, 6]]);
    await score(page, '6 moves', '0 pairs left', 'Best 6');

    // WHEN the first tab plays on, THEN what it saves keeps the best score
    await button(page, 'Play again').tap();
    await pairs(page, [1]);
    await saved(page);
    await score(second, '1 move', '5 pairs left', 'Best 6');
    expect(results(app), 'stored pairs, moves, best').toEqual([[1, 1, 6]]);
});

test('two thumbs turn both tiles, a finger that scrolls turns none, a quick third tap counts', async ({ app }) => {
    // GIVEN a clock that stands still so that two different open tiles stay open
    const page = await open(app, { ...PHONE, now: 0 });
    await page.clock.pauseAt(3_600_000);
    await page.setViewportSize({ width: 375, height: 500 });

    // WHEN both thumbs hit the two tiles of a pair at once, THEN the pair is found in one move
    await fingers(page, [tile(page, 1), tile(page, 7)]);
    await says(page, 'Triangle pair!');
    await score(page, '1 move', '5 pairs left');

    // WHEN a finger that starts on a tile scrolls the page, THEN that tile stays closed and the next one tapped is the only one open
    await fingers(page, [tile(page, 3)], 40, 80);
    await expect.poll(() => page.evaluate(() => scrollY > 0), 'the page scrolled').toBe(true);
    await tile(page, 4).tap();
    await says(page, 'Cross. Pick another tile.');

    // WHEN the visitor taps a different tile and at once a third one, THEN only the third stays open, also after the moment the two would have had
    for (const n of [5, 6]) await tile(page, n).tap();
    await page.clock.runFor(850);
    await expect(page.locator('.face:not(.match)'), 'open tiles').toHaveCount(1);
    await expect(tile(page, 6), 'third tile').toHaveAccessibleName('Tile 6, Circle');
    await score(page, '2 moves', '5 pairs left');
});

test('a refused save does not stop the game and can be tried again; the best score of another device stays', async ({ app }) => {
    // WHEN a human check cannot run (status 429 too) and then the server is busy, THEN the line under the tiles says so, with Retry
    const page = await open(app, PHONE), retry = button(page, 'Retry save');
    const check = [() => pairs(page, [1]), 429, { code: 'STATE_CHALLENGE' }, "The check couldn't load, so this wasn't saved. Reload the page and try again."];
    for (const [act, status, json, reason] of [check, [() => retry.tap(), 503, { message: 'The server is busy.' }, 'The server is busy.']]) {
        await page.unroute(SAVE);
        await app.refuse(page, SAVE, { method: 'PUT', status, times: Infinity, json });
        await act();
        await saved(page, `Game not saved. You can keep playing. ${reason}`);
        await announces(page, 'Triangle pair!', `Game not saved. You can keep playing. ${reason}`);
    }
    await app.shot('375-light-error');
    expect(results(app), 'stored games').toEqual([]);

    // THEN leaving asks first, and Retry saves the game
    await nearlyLeave(page);
    await page.unroute(SAVE);
    await retry.tap();
    await saved(page);
    await announces(page, 'Triangle pair!', 'Game saved.');
    expect(results(app), 'stored pairs, moves, best').toEqual([[1, 1, null]]);

    // WHEN the visitor's phone finishes the round while this page stays in sight, THEN its next save keeps that best score and shows it
    const phone = await app.open(PHONE);
    await ready(phone, 'Welcome back. Pick a tile.');
    await pairs(phone, [2, 3, 4, 5, 6]);
    await saved(phone);
    expect(results(app), 'stored pairs, moves, best').toEqual([[6, 6, 6]]);
    await pairs(page, [2]);
    await score(page, '2 moves', '4 pairs left', 'Best 6');
    await saved(page);
    expect(results(app), 'stored pairs, moves, best').toEqual([[2, 2, 6]]);
});

test('a browser that blocks cookies: the page says what saving needs, also after Retry, and the game goes on', async ({ app }) => {
    const page = await app.open(PHONE);
    await app.withoutCookies(page);
    await ready(page, 'Pick any tile to start.');
    for (const control of [tile(page, 1), button(page, 'Retry save')]) {
        await control.tap();
        await saved(page, 'Game not saved. You can keep playing. Saving needs cookies. Allow cookies for this page, then reload.');
    }
    await expect(tile(page, 2), 'the next tile').toBeEnabled();
});

test('works inside a frame on another page; a copy without Page data can be played and says that nothing is saved', async ({ app }) => {
    const game = (await open(app, { ...PHONE, framed: true })).frameLocator('iframe');
    await app.shot('375-light-framed');
    await pairs(game, [1, 2, 3, 4, 5, 6]);
    await says(game, 'All six pairs in 6 moves! Best score: 6.');

    // WHEN the visitor plays again, THEN the tiles are laid anew; the round takes more moves, so the result names both numbers
    await button(game, 'Play again').tap();
    await score(game, '0 moves', '6 pairs left', 'Best 6');
    await expect(tile(game, 1), 'where the keyboard goes on').toBeFocused();
    for (const n of [1, 2]) await tile(game, n).tap();
    await says(game, 'Star and Diamond. Try again.');
    await pairs(game, [1, 2, 3, 4, 5, 6]);
    await says(game, 'All six pairs in 7 moves! Best score: 6.');
    await saved(game);
    expect(results(app), 'stored pairs, moves, best').toEqual([[6, 7, 6]]);

    // WHEN saving fails once, THEN the page works; for longer, it says when to come back; on a copy that never saves, only that
    const page = await open(app, { ...PHONE, visitor: 'ben' });
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await ready(page, 'Pick any tile to start.');
    await saved(page, '');
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await saved(page, 'Saving is not available right now. Reload the page or try again later. You can play without saving.');
    await app.withoutPageData(page);
    await saved(page, 'This copy does not save games. You can play without saving.');
    await pairs(page, [1]);
    await score(page, '1 move', '5 pairs left');
    await expect(page.locator('#privacy'), 'line about saving').toBeHidden();
});
