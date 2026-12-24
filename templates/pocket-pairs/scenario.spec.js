import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const tile = (page, n) => page.getByRole('button', { name: new RegExp(`^Tile ${n},`) });
const games = (app) => app.entries('saves').map((entry) => entry.value);

// Tiles stay disabled until a saved game is loaded, so "enabled" means the page is ready.
async function ready(page, says) {
    await expect(tile(page, 12), 'page is ready').toBeEnabled();
    await expect(page.locator('#outcome'), 'line under the tiles').toHaveText(says);
}

// Without chance every shuffle lays the two tiles of a pair six places apart: 1 and 7, 2 and 8, up to 6 and 12.
async function open(app, options) {
    const page = await app.open(options);
    await page.addInitScript(() => { Math.random = () => 0; });
    await page.reload();
    await ready(options.framed ? page.frameLocator('iframe') : page, 'Pick any tile to start.');
    return page;
}

async function score(page, moves, left, best = '') {
    await expect(page.locator('.score > span'), 'moves, pairs left, best').toHaveText([moves, left, best]);
}

async function pair(page, n, act) {
    for (const place of [n, n + 6]) await act(tile(page, place));
}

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
    test(`${width} px ${theme}: finds six pairs with a reload on the way and plays again`, async ({ app }) => {
        // GIVEN twelve tiles, face down
        const page = await open(app, { width, theme });
        await score(page, '0 moves', '6 pairs left');
        await app.shot(`${width}-${theme}-start`);

        // WHEN the first two tiles differ and the next two are a pair, THEN each try is a move and the pair stays open
        for (const n of [1, 2]) await act(tile(page, n));
        await expect(page.locator('#outcome'), 'line under the tiles').toHaveText('Triangle and Star. Try again.');
        await expect(page.locator('.face'), 'open tiles').toHaveCount(0);
        await score(page, '1 move', '6 pairs left');
        await pair(page, 1, act);
        await expect(page.locator('#outcome'), 'line under the tiles').toHaveText('Triangle pair!');
        await score(page, '2 moves', '5 pairs left');
        await expect(page.locator('#saved'), 'saving').toHaveText('Game saved.');

        // WHEN the visitor reloads, THEN the game goes on where it stopped
        await page.reload();
        await ready(page, 'Welcome back. Pick a tile.');
        await score(page, '2 moves', '5 pairs left');
        await expect(tile(page, 7), 'second tile of the pair').toHaveAccessibleName('Tile 7, Triangle, matched');

        // WHEN the other five pairs are found, THEN the result is the first best score
        for (const n of [2, 3, 4, 5, 6]) await pair(page, n, act);
        await expect(page.locator('#outcome'), 'result').toHaveText('All six pairs in 7 moves! Best score: 7.');
        await score(page, '7 moves', '0 pairs left', 'Best 7');
        await expect(page.locator('#saved'), 'saving').toHaveText('Game saved.');
        expect(await page.locator('#replay:focus').count(), 'keyboard on Play again, no focus moved for a finger').toBe(Number(act === byKeyboard));
        await app.shot(`${width}-${theme}-done`);

        // WHEN the visitor plays again, THEN the tiles are laid anew and the best score stays
        await act(page.getByRole('button', { name: 'Play again' }));
        await expect(page.locator('#outcome'), 'line under the tiles').toHaveText('New round. Best score: 7 moves.');
        await score(page, '0 moves', '6 pairs left', 'Best 7');
        await expect(tile(page, 1), 'first tile').toBeFocused();
        await expect(page.locator('#saved'), 'saving').toHaveText('Game saved.');
        expect(games(app), 'stored games').toEqual([{ deck: [2, 3, 4, 5, 0, 1, 2, 3, 4, 5, 0, 1], matched: [], moves: 0, best: 7 }]);
    });
}

test('visitors play games of their own, the author removes one', async ({ app }) => {
    // GIVEN Ada found one pair in one move
    const phone = { width: 375, theme: 'light' };
    const ada = await open(app, { ...phone, visitor: 'ada' });
    await pair(ada, 1, byTouch);
    await score(ada, '1 move', '5 pairs left');
    await expect(ada.locator('#saved'), 'saving').toHaveText('Game saved.');

    // WHEN Ben opens the page, THEN he starts from zero and sees nothing of the author's
    const ben = await open(app, { ...phone, visitor: 'ben' });
    await score(ben, '0 moves', '6 pairs left');
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    for (const n of [1, 2, 3]) await pair(ben, n, byTouch);
    await score(ben, '3 moves', '3 pairs left');
    await expect(ben.locator('#saved'), 'saving').toHaveText('Game saved.');

    // WHEN the author opens the page, THEN every game is listed, the newest first
    const author = await app.owner({ ...phone, now: Date.now() });
    const rows = author.locator('#owner-list li');
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(rows, 'all games').toHaveText([/^Visitor \w{6}3 of 6 pairs · 3 movesRemove$/, /^Visitor \w{6}1 of 6 pairs · 1 moveRemove$/]);
    await app.shot('375-light-author');

    // WHEN he presses Remove on Ben's game twice, quickly, THEN it only asks, and the question goes away again
    const remove = rows.first().getByRole('button');
    await remove.dblclick();
    await expect(remove, 'question after a double press').toHaveText('Sure?');
    await author.clock.fastForward(4000);
    await expect(remove, 'button after 4 seconds').toHaveText('Remove');
    expect(games(app).map((game) => game.moves), 'moves of the stored games').toEqual([1, 3]);

    // WHEN he confirms half a second after the first press, THEN exactly that game goes, and Ben starts anew
    await remove.click();
    await author.clock.fastForward(500);
    await remove.click();
    await expect(rows, 'games left').toHaveText([/1 of 6 pairs · 1 moveRemove$/]);
    await expect(remove, 'the next Remove').toBeFocused();
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    expect(games(app).map((game) => game.moves), 'moves of the stored games').toEqual([1]);
    await ben.reload();
    await ready(ben, 'Pick any tile to start.');
});

test('an old tab goes on with the newer game, and quick play is saved though the server asks to wait', async ({ app }) => {
    // GIVEN one pair found, the game open in two tabs, and a clock that stands still
    const page = await open(app, { width: 375, now: 0 });
    await pair(page, 1, byTouch);
    await expect(page.locator('#saved'), 'saving').toHaveText('Game saved.');
    const second = await page.context().newPage();
    await second.goto(page.url());
    await ready(second, 'Welcome back. Pick a tile.');
    await page.clock.pauseAt(3_600_000);
    // WHEN the second tab finishes the round while the server takes nothing more, THEN it does not call the game saved
    const json = { status: 429, code: 'STATE_RATE_LIMITED', message: 'Too much at once. Try again in a moment.' };
    await second.route('**/saves/slot1', (route) => route.fulfill({ status: 429, headers: { 'retry-after': '2' }, json }));
    app.expectError(/status of 429/);
    for (const n of [2, 3, 4, 5, 6]) await pair(second, n, byTouch);
    await expect(second.locator('#outcome'), 'result').toHaveText('All six pairs in 6 moves! Best score: 6.');
    await expect(second.locator('#saved'), 'saving').toHaveText('Saving…');
    expect(games(app).map((game) => game.moves), 'moves of the stored games').toEqual([1]);
    // THEN leaving asks first: the server does not have the last pairs yet
    const asked = second.waitForEvent('dialog').then((dialog) => dialog.dismiss());
    await second.evaluate(() => { location.reload(); });
    await asked;
    // WHEN the time the server asked for is over, THEN the whole round is saved without a press
    await second.unroute('**/saves/slot1');
    await second.clock.runFor(2000);
    await expect(second.locator('#saved'), 'saving').toHaveText('Game saved.');
    expect(games(app).map(({ matched, moves, best }) => [matched.length, moves, best]), 'stored pairs, moves, best').toEqual([[6, 6, 6]]);
    // THEN the first tab shows the same round, and what it saves next keeps the best score
    await score(page, '6 moves', '0 pairs left', 'Best 6');
    await page.getByRole('button', { name: 'Play again' }).tap();
    await pair(page, 1, byTouch);
    await expect(page.locator('#saved'), 'saving').toHaveText('Game saved.');
    await score(second, '1 move', '5 pairs left', 'Best 6');
    expect(games(app).map(({ matched, moves, best }) => [matched.length, moves, best]), 'stored pairs, moves, best').toEqual([[1, 1, 6]]);
});

test('two thumbs turn both tiles, a finger that scrolls turns none, a drawing comes with the front, a quick third tap counts', async ({ app }) => {
    // GIVEN a clock that stands still so that two different open tiles stay open
    const page = await open(app, { width: 375, now: 0 });
    await page.clock.pauseAt(3_600_000);
    await page.setViewportSize({ width: 375, height: 500 });
    // WHEN both thumbs hit the two tiles of a pair at once, THEN the pair is found in one move
    await fingers(page, [tile(page, 1), tile(page, 7)]);
    await expect(page.locator('#outcome'), 'line under the tiles').toHaveText('Triangle pair!');
    await score(page, '1 move', '5 pairs left');
    // WHEN one finger and then a key turn a tile each, THEN that is one more move
    await byTouch(tile(page, 2));
    await byKeyboard(tile(page, 8));
    await score(page, '2 moves', '4 pairs left');
    // WHEN a finger that starts on a tile scrolls the page and the next tile begins to turn, held at its first moment,
    // THEN only that one is open and its back still empty; the drawing is there after the turn
    await fingers(page, [tile(page, 3)], 40, 80);
    await expect.poll(() => page.evaluate(() => scrollY > 0), 'the page scrolled').toBe(true);
    const motion = await page.context().newCDPSession(page);
    await motion.send('Animation.enable');
    await motion.send('Animation.setPlaybackRate', { playbackRate: 0 });
    await byKeyboard(tile(page, 4));
    await expect(page.locator('#outcome'), 'line under the tiles').toHaveText('Cross. Pick another tile.');
    const drawing = tile(page, 4).locator('svg');
    await expect(drawing, 'drawing on the back').toHaveCSS('opacity', '0');
    await motion.send('Animation.setPlaybackRate', { playbackRate: 1 });
    await expect(drawing, 'drawing on the front').toHaveCSS('opacity', '1');
    // WHEN the visitor taps a different tile and at once a third one, THEN only the third stays open, also after the moment the two would have had
    for (const n of [5, 6]) await tile(page, n).tap();
    await page.clock.runFor(850);
    await expect(page.locator('.face:not(.match)'), 'open tiles').toHaveCount(1);
    await expect(tile(page, 6), 'third tile').toHaveAccessibleName('Tile 6, Circle');
    await score(page, '3 moves', '4 pairs left');
});

test('a refused save does not stop the game and can be tried again', async ({ app }) => {
    const page = await open(app, { width: 375 }), retry = page.getByRole('button', { name: 'Retry save' });
    // WHEN a human check cannot run (status 429 too) and then the server is busy, THEN the line under the tiles says so, with Retry
    const check = [() => pair(page, 1, byTouch), 429, { code: 'STATE_CHALLENGE' }, "The check couldn't load, so this wasn't saved. Reload the page and try again."];
    for (const [act, status, json, reason] of [check, [() => retry.tap(), 503, { message: 'The server is busy.' }, 'The server is busy.']]) {
        await page.route('**/saves/slot1', (route) => route.fulfill({ status, json }));
        app.expectError(new RegExp(`status of ${status}`));
        await act();
        await expect(page.locator('#saved'), 'error under the tiles').toHaveText(`Game not saved. You can keep playing. ${reason}`);
    }
    await app.shot('375-light-error');
    expect(games(app), 'stored games').toEqual([]);
    // THEN leaving asks first, and Retry saves the game
    await Promise.all([page.waitForEvent('dialog').then((dialog) => dialog.dismiss()), page.evaluate(() => { location.reload(); })]);
    await page.unroute('**/saves/slot1');
    await retry.press('Enter');
    await expect(page.locator('#saved'), 'saving').toHaveText('Game saved.');
    await expect(tile(page, 2), 'first closed tile').toBeFocused();
    expect(games(app), 'stored games').toEqual([{ deck: [1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5, 0], matched: [1], moves: 1, best: null }]);
});

test('works inside a frame on another page; a copy without Page data can be played and says that nothing is saved', async ({ app }) => {
    const framed = await open(app, { width: 375, framed: true }), game = framed.frameLocator('iframe');
    await app.shot('375-light-framed');
    for (const n of [1, 2, 3, 4, 5, 6]) await pair(game, n, byTouch);
    await expect(game.locator('#outcome'), 'result').toHaveText('All six pairs in 6 moves! Best score: 6.');
    // WHEN a thumb lands just above Play again and the next round takes more moves, THEN the result names both numbers
    const again = await game.getByRole('button', { name: 'Play again' }).boundingBox();
    await framed.touchscreen.tap(again.x + again.width / 2, again.y - 13);
    for (const n of [1, 2]) await tile(game, n).tap();
    for (const n of [1, 2, 3, 4, 5, 6]) await pair(game, n, byTouch);
    await expect(game.locator('#outcome'), 'result').toHaveText('All six pairs in 7 moves! Best score: 6.');
    await expect(game.locator('#saved'), 'saving').toHaveText('Game saved.');
    expect(games(app).map(({ moves, best }) => ({ moves, best })), 'stored result').toEqual([{ moves: 7, best: 6 }]);

    const page = await open(app, { width: 375, visitor: 'ben' });
    const says = (text) => expect(page.locator('#saved'), 'saving').toHaveText(text);
    // WHEN Page data fails once, THEN the page simply works; twice or for good, THEN the line under the tiles says which
    let failures = 1;
    app.expectError(/status of 503/);
    await page.route('**/_bp/state/v1', (route) => (failures-- > 0 ? route.fulfill({ status: 503 }) : route.fallback()));
    await page.reload();
    await ready(page, 'Pick any tile to start.');
    await says('');
    failures = 2;
    await page.reload();
    await says('Saving is not available right now. Reload the page or try again later. You can play without saving.');
    await app.withoutPageData(page);
    await says('This copy does not save games. You can play without saving.');
    await pair(page, 1, byTouch);
    await score(page, '1 move', '5 pairs left');
    await expect(page.locator('#privacy'), 'line about saving').toBeHidden();
});
