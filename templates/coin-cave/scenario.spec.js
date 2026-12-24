import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name });
const rock = (page) => button(page, 'Dig');
const games = (app) => app.entries('saves').map((entry) => entry.value);

// Dig stays disabled until a saved game is loaded, so "enabled" means the page is ready.
async function ready(page, players) {
    await expect(rock(page), 'page is ready').toBeEnabled();
    await expect(page.locator('#players'), 'players so far').toHaveText(players);
}

const dig = async (page, times, act = (control) => control.click()) => { for (let i = 0; i < times; i += 1) await act(rock(page)); };
const numbers = (page, ...shown) => expect(page.locator('.stat b'), 'depth, coins, coins per tap').toHaveText(shown);
// The page saves by itself and says so once the digging has stopped.
const saved = (page, text) => expect(page.locator('#saved'), 'notice').toHaveText(text);
const byTouch = (control) => control.tap();
const byKeyboard = (control) => control.press('Enter');
// Fingers land one after the other, 50 px apart on the same control, move up together and lift at once. tap() lifts one before the next lands.
async function fingers(page, controls, ...up) {
    const session = await page.context().newCDPSession(page), boxes = await Promise.all(controls.map((control) => control.boundingBox()));
    const points = (by) => boxes.map((box, id) => ({ x: box.x + box.width / 2 + 50 * id * (box.x === boxes[0].x), y: box.y + box.height / 2 - by, id }));
    const steps = [...boxes.map((_, n) => ['touchStart', points(0).slice(0, n + 1)]), ...up.map((by) => ['touchMove', points(by)]), ['touchEnd', []]];
    for (const [type, touchPoints] of steps) await session.send('Input.dispatchTouchEvent', { type, touchPoints });
}
// Remove asks first: the second press counts half a second later. Rows that just moved take no press for as long.
async function removeRow(page, row) {
    await page.clock.fastForward(500);
    await row.getByRole('button', { name: 'Remove' }).click();
    await page.clock.fastForward(500);
    await row.getByRole('button', { name: 'Sure?' }).click();
}
// One tap a second, on a clock that stands still otherwise.
const slowly = (control) => control.click().then(() => control.page().clock.runFor(1000));

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: digs, buys, finds gems, reaches clay and goes on after a reload`, async ({ app }) => {
        // GIVEN a cave nobody has dug in
        const page = await app.open({ width, theme });
        const news = page.locator('#find');
        await ready(page, 'Be the first to dig');
        await numbers(page, '0', '0', '1');
        await expect(button(page, 'Pickaxe'), 'pickaxe without coins').toBeDisabled();
        await app.shot(`${width}-${theme}-start`);

        // WHEN ten digs pay for a stronger pickaxe, THEN each dig brings two coins and the 20th a gem worth ten digs
        await dig(page, 10, act);
        await numbers(page, '10', '10', '1');
        await act(button(page, 'Pickaxe'));
        await numbers(page, '10', '0', '2');
        await expect(rock(page), 'rock after the last coins are spent').toBeFocused();
        await dig(page, 10, act);
        await numbers(page, '20', '40', '2');
        await expect(news, 'news').toHaveText('Gem found! +20 coins.');
        await expect(page.locator('#plus'), 'the same amount on the rock').toHaveText('+20 coins');

        // WHEN the gem pays for a lens, THEN the next gem is worth twelve digs, and clay doubles every tap
        await act(button(page, 'Gem lens'));
        await numbers(page, '20', '5', '2');
        await dig(page, 20, act);
        await numbers(page, '40', '69', '4');
        await expect(news, 'news').toHaveText('Gem found! +24 coins. Clay reached!');
        await expect(page.locator('#sign'), 'sign in the cave').toHaveText('Layer: Clay');
        // THEN the game is saved, and a reload goes on where it stopped
        await saved(page, 'Saved · 40 m deep, 69 coins');
        await expect(page.locator('#players'), 'players so far').toHaveText('1 player');
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await saved(page, 'Welcome back! Your game is loaded.');
        await numbers(page, '40', '69', '4');
        await expect(page.locator('.milestones label'), 'what comes next').toHaveText(['Stone in 80 m', 'Gem in 20 digs']);
        await expect(button(page, 'Pickaxe'), 'next pickaxe').toContainText('40 coins · 4 → 6 per tap');
        await expect(button(page, 'Gem lens'), 'next lens').toContainText('100 coins · 48 → 56 per gem');
        expect(games(app), 'stored games').toEqual([{ depth: 40, coins: 69, power: 2, taps: 40, lens: 1 }]);
    });
}

test('visitors dig in caves of their own, one starts over, the author removes a game', async ({ app }) => {
    // GIVEN Ada dug; reduced motion writes what a dig brought on the rock, nothing flies
    const phone = { width: 375, theme: 'light', reducedMotion: true };
    const ada = await app.visitor('ada', { ...phone, now: Date.now() });
    await dig(ada, 3);
    await expect(ada.getByText('+1 coin', { exact: true }), 'what the last dig brought').toBeVisible();
    expect(await ada.locator('#rewards > *, #fx > *, .chip:visible').count(), 'flying parts').toBe(0);
    await saved(ada, 'Saved · 3 m deep, 3 coins');
    // WHEN Ben opens the page, THEN his cave is untouched and he sees nothing of the author's
    const ben = await app.visitor('ben', phone);
    await ready(ben, '1 player');
    await numbers(ben, '0', '0', '1');
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await dig(ben, 5);
    await saved(ben, 'Saved · 5 m deep, 5 coins');
    await expect(ben.locator('#players'), 'players so far').toHaveText('2 players');
    // WHEN the author opens the page, THEN every game is listed, the newest first
    const author = await app.owner({ ...phone, now: Date.now() });
    const rows = author.locator('#owner-list li'), bens = rows.filter({ hasText: /^5 m deep/ }), remove = bens.getByRole('button');
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(rows, 'all games').toHaveText([/^5 m deep, 5 coinsvisitor \w{6} · .+Remove$/, /^3 m deep, 3 coinsvisitor \w{6} · .+Remove$/]);
    await app.shot('375-light-author');
    // WHEN he presses Remove on Ben's game twice, quickly, THEN it only asks, and the question goes away again
    await author.clock.fastForward(500);
    await remove.dblclick();
    await expect(remove, 'question after a double press').toHaveText('Sure?');
    await author.clock.fastForward(4000);
    await expect(remove, 'button after 4 seconds').toHaveText('Remove');
    expect(games(app).map((game) => game.depth), 'stored depths').toEqual([3, 5]);
    // WHEN Cleo digs, THEN her game joins the list by itself and the focus stays on Ben's row
    const cleo = await app.visitor('cleo', phone);
    await dig(cleo, 1);
    await saved(cleo, 'Saved · 1 m deep, 1 coin');
    await author.clock.fastForward(7000);
    await expect(rows, 'all games').toHaveText([/^1 m deep, 1 coinvisitor/, /^5 m deep/, /^3 m deep/]);
    await expect(remove, 'the same Remove').toBeFocused();
    // WHEN he confirms without a connection, THEN the reason stands in the row that was pressed
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.context().setOffline(true);
    await removeRow(author, bens);
    await expect(bens.getByText("Couldn't reach BrewPage. Check your connection and try again."), 'reason in the row').toBeInViewport({ ratio: 1 });
    await author.context().setOffline(false);
    // WHEN he confirms half a second after the first press, THEN exactly that game goes and Ben starts at the top;
    // the answer stays though the author's own game cannot be read right after it
    await author.route('**/saves/slot1', (route) => route.fulfill({ status: 503, json: { message: 'The server is busy.' } }));
    app.expectError(/status of 503/);
    await removeRow(author, bens);
    await expect(rows, 'games left').toHaveText([/^1 m deep/, /^3 m deep/]);
    await expect(rows.last().getByRole('button'), 'the next Remove').toBeFocused();
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(author.locator('#players'), 'players so far').toHaveText('2 players');
    await ben.reload();
    await ready(ben, '2 players');
    await numbers(ben, '0', '0', '1');
    // WHEN Ada presses Start over twice, quickly, THEN it only asks; a press after that takes her saved game as well
    await button(ada, 'Start over').dblclick();
    await expect(button(ada, 'Press again to start over'), 'question after a double press').toBeVisible();
    await numbers(ada, '3', '3', '1');
    await ada.clock.fastForward(500);
    await button(ada, 'Press again to start over').click();
    await saved(ada, 'New game started.');
    await numbers(ada, '0', '0', '1');
    await expect(rock(ada), 'rock of the new game').toBeFocused();
    expect(games(app).map((game) => game.depth), 'stored depths').toEqual([1]);
});

test('the game is saved while the digging still goes on and on leaving; an old tab goes on with the newer game', async ({ app }) => {
    const page = await app.open({ width: 375, now: 0 });
    await ready(page, 'Be the first to dig');
    await page.clock.pauseAt(60_000);
    await dig(page, 5, slowly);
    await expect.poll(() => games(app).map((game) => game.depth), 'stored depth').toEqual([4]);
    await page.reload();
    await numbers(page, '5', '5', '1');
    // WHEN the visitor digs on in a second tab, THEN the first one shows it at once and its next dig counts on from there
    const context = page.context(), second = await context.newPage();
    await second.goto(page.url());
    await numbers(second, '5', '5', '1');
    const turns = [[second, page, 3, '8'], [page, second, 1, '9'], [second, page, 1, '10']];
    for (const [from, to, times, depth] of turns) await dig(from, times).then(() => numbers(to, depth, depth, '1'));
    // WHEN the page is hidden before its next save is due, THEN the game is saved at once, with the last dig of the other tab
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden' }).dispatchEvent(new Event('visibilitychange')); });
    await expect.poll(() => games(app).map((game) => game.depth), 'stored depth').toEqual([10]);
    // WHEN he buys and the browser drops the save of the closing tab, THEN the next visit has the purchase and saves it
    await second.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible' }); });
    await button(second, 'Pickaxe').click();
    for (const tab of [page, second]) await tab.close();
    expect(games(app).map((game) => game.power), 'stored pickaxe').toEqual([1]);
    const next = await context.newPage(), other = await context.newPage();
    for (const tab of [next, other]) await tab.goto(page.url()).then(() => numbers(tab, '10', '0', '2'));
    await next.clock.runFor(2000);
    await expect.poll(() => games(app).map((game) => game.power), 'stored pickaxe').toEqual([2]);
    // WHEN one tab starts over right after a dig, THEN the other one does too and nothing brings the old game back
    await dig(other, 1);
    await button(other, 'Start over').click();
    await other.clock.runFor(500);
    await button(other, 'Press again to start over').click();
    await numbers(next, '0', '0', '1');
    await next.reload().then(() => ready(next, 'Be the first to dig'));
    await numbers(next, '0', '0', '1');
});

test('two thumbs at once both count, a finger that scrolls the page digs nothing', async ({ app }) => {
    const page = await app.open({ width: 375 });
    await ready(page, 'Be the first to dig');
    // WHEN both thumbs hit the rock at once, five times, THEN that is ten digs
    for (let i = 0; i < 5; i += 1) await fingers(page, [rock(page), rock(page)]);
    await numbers(page, '10', '10', '1');
    // WHEN one digs while the other buys, THEN both happen, once each
    await fingers(page, [rock(page), button(page, 'Pickaxe')]);
    await numbers(page, '11', '1', '2');
    // WHEN one finger and a key follow, THEN each digs once
    for (const act of [byTouch, byKeyboard]) await dig(page, 1, act);
    await numbers(page, '13', '5', '2');
    // WHEN a finger that starts on the rock scrolls the page, THEN nothing is dug
    await fingers(page, [rock(page)], 40, 80);
    await expect.poll(() => page.evaluate(() => scrollY > 0), 'the page scrolled').toBe(true);
    await dig(page, 1, byKeyboard);
    await numbers(page, '14', '7', '2');
});

test('a refused save keeps the coins and can be tried again', async ({ app }) => {
    const page = await app.open({ width: 375, now: 0 });
    await ready(page, 'Be the first to dig');
    await page.clock.pauseAt(60_000);
    const answers = ['The server is busy.', 'The server is still busy.', 'The server is busy again.'];
    await page.route('**/saves/slot1', (route) => route.fulfill({ status: 503, json: { message: answers.shift() } }));
    app.expectError(/status of 503/);
    await dig(page, 2);
    await page.clock.runFor(9000);
    await expect(page.locator('.err'), 'error under Start over').toHaveText('Progress has not been saved. The server is busy.');
    await numbers(page, '2', '2', '1');
    await app.shot('375-light-error');
    // WHEN the visitor leaves, THEN the page asks him first and the server once more
    await Promise.all([page.waitForEvent('dialog').then((dialog) => dialog.dismiss()), page.evaluate(() => { location.reload(); })]);
    await expect(page.locator('.err'), 'the next error').toHaveText('Progress has not been saved. The server is still busy.');
    // WHEN the digging goes on later, THEN the page asks once more, not on every tap
    await dig(page, 3, slowly);
    await page.clock.runFor(2000);
    await expect(page.locator('.err'), 'the third error').toHaveText('Progress has not been saved. The server is busy again.');
    // WHEN the answer to Retry takes its time, THEN the button says that the press counted, also after a second one
    const { promise: answer, resolve } = Promise.withResolvers();
    await page.route('**/saves/slot1', (route) => answer.then(() => route.continue()));
    await page.clock.resume();
    await button(page, 'Retry save').dblclick();
    await expect(button(page, 'Saving…'), 'button until the answer').toBeVisible();
    resolve();
    await saved(page, 'Saved · 5 m deep, 5 coins');
    await expect(rock(page), 'rock after the retry').toBeFocused();
    expect(games(app), 'stored games').toEqual([{ depth: 5, coins: 5, power: 1, taps: 5, lens: 0 }]);
});

test('works inside a frame on another page; a copy without Page data can be played and says that nothing is saved', async ({ app }) => {
    const framed = await app.open({ width: 375, framed: true }), cave = framed.frameLocator('iframe');
    await ready(cave, 'Be the first to dig');
    await app.shot('375-light-framed');
    await dig(cave, 4);
    await saved(cave, 'Saved · 4 m deep, 4 coins');

    const page = await app.open({ width: 375 });
    const note = (text) => expect(page.locator('#note'), 'note above the cave').toHaveText(text);
    // WHEN Page data fails once, THEN the page simply works; twice or for good, THEN the note says which
    let failures = 1;
    app.expectError(/status of 503/);
    await page.route('**/_bp/state/v1', (route) => (failures-- > 0 ? route.fulfill({ status: 503 }) : route.fallback()));
    await page.reload();
    await ready(page, '1 player');
    failures = 2;
    await page.reload();
    await note('Saving is not available right now. Reload the page or try again later. You can still dig.');
    await app.withoutPageData(page);
    await note('This copy does not save games. You can still dig.');
    await dig(page, 2);
    await numbers(page, '2', '2', '1');
    await expect(page.locator('#privacy'), 'line about saving').toBeHidden();
});
