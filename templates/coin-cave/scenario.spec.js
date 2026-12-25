import { expect, matrix, test } from '../../tests/fixtures.js';

const PHONE = { width: 375 };
const SAVE = '**/saves/slot1';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name });
const rock = (page) => button(page, 'Dig');
const games = (app) => app.entries('saves').map((entry) => entry.value);
const depths = (app) => games(app).map((game) => game.depth);
const numbers = (page, ...shown) => expect(page.locator('.stat b'), 'depth, coins, coins per tap').toHaveText(shown);
// The page saves by itself and says so once the digging has stopped.
const saved = (page, text) => expect(page.locator('#saved'), 'notice').toHaveText(text);

// Dig stays disabled until a saved game is loaded, so "enabled" means the page is ready.
async function ready(page, players) {
    await expect(rock(page), 'page is ready').toBeEnabled();
    await expect(page.locator('#players'), 'players so far').toHaveText(players);
}

const byTouch = (control) => control.tap();
const byKeyboard = (control) => control.press('Enter');
// One tap a second, on a clock that stands still otherwise.
const slowly = (control) => control.click().then(() => control.page().clock.runFor(1000));
const dig = async (page, times, act = (control) => control.click()) => { for (let i = 0; i < times; i += 1) await act(rock(page)); };

// Fingers land one after the other, 50 px apart on the same control, move up together and lift at once. tap() lifts one before the next lands.
async function fingers(page, controls, ...up) {
    const session = await page.context().newCDPSession(page), boxes = await Promise.all(controls.map((control) => control.boundingBox()));
    const points = (by) => boxes.map((box, id) => ({ x: box.x + box.width / 2 + 50 * id * (box.x === boxes[0].x), y: box.y + box.height / 2 - by, id }));
    const steps = [...boxes.map((_, n) => ['touchStart', points(0).slice(0, n + 1)]), ...up.map((by) => ['touchMove', points(by)]), ['touchEnd', []]];
    for (const [type, touchPoints] of steps) await session.send('Input.dispatchTouchEvent', { type, touchPoints });
}

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: digs, buys, finds gems, reaches clay and goes on after a reload`, async ({ app }) => {
        // GIVEN a cave nobody has dug in
        const page = await app.open({ width, theme }), news = page.locator('#find');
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

        // WHEN the gem pays for a lens, THEN the next gem is worth twelve digs, and clay doubles every tap
        await act(button(page, 'Gem lens'));
        await numbers(page, '20', '5', '2');
        await dig(page, 20, act);
        await numbers(page, '40', '69', '4');
        await expect(news, 'news').toHaveText('Gem +24! Clay pays 4 per tap.');

        // THEN the game is saved, and a reload goes on where it stopped
        await saved(page, 'Saved · 40 m deep, 69 coins');
        await expect(page.locator('#players'), 'players so far').toHaveText('1 player');
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await saved(page, 'Welcome back! Your game is loaded.');
        await numbers(page, '40', '69', '4');
        await expect(page.locator('.milestones label'), 'what comes next').toHaveText(['Stone in 80 m', 'Gem in 20 digs']);
        expect(games(app), 'stored games').toEqual([{ depth: 40, coins: 69, power: 2, taps: 40, lens: 1 }]);
    });
}

test('visitors dig in caves of their own, the author removes a game, a visitor starts over', async ({ app }) => {
    // GIVEN Ada dug three times
    const ada = await app.visitor('ada', { ...PHONE, now: Date.now() });
    await dig(ada, 3);
    await saved(ada, 'Saved · 3 m deep, 3 coins');

    // WHEN Ben opens the page, THEN his cave is untouched and he sees nothing of the author's
    const ben = await app.visitor('ben', PHONE);
    await ready(ben, '1 player');
    await numbers(ben, '0', '0', '1');
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await dig(ben, 5);
    await saved(ben, 'Saved · 5 m deep, 5 coins');

    // WHEN the author opens the page, THEN every game is listed, the newest first
    const author = await app.owner({ ...PHONE, now: Date.now() }), rows = author.locator('#owner-list li');
    await expect(rows, 'all games').toHaveText([/^5 m deep, 5 coinsvisitor \w{6} · .+Remove$/, /^3 m deep, 3 coinsvisitor \w{6} · .+Remove$/]);

    // WHEN he digs himself, THEN the row of his own game says so
    await dig(author, 1);
    await author.clock.fastForward(2000);
    await expect(rows, 'all games').toHaveText([/^1 m deep, 1 coinyou · .+Remove$/, /^5 m deep, 5 coinsvisitor/, /^3 m deep, 3 coinsvisitor/]);
    await app.shot('375-light-author');

    // WHEN he removes Ben's game, after a slip and a lost connection, THEN exactly that game goes and Ben starts at the top
    await app.nearlyRemoveRow(author, rows.nth(1));
    await app.removeRow(author, rows.nth(1));
    await expect(rows, 'games left').toHaveText([/^1 m deep, 1 coinyou/, /^3 m deep/]);
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(author.locator('#players'), 'players so far').toHaveText('2 players');
    await ben.reload();
    await ready(ben, '2 players');
    await numbers(ben, '0', '0', '1');

    // WHEN Ben digs again, THEN his game joins the author's list by itself and the focus stays on the Remove of Ada's
    await dig(ben, 1);
    await saved(ben, 'Saved · 1 m deep, 1 coin');
    await author.clock.fastForward(7000);
    await expect(rows, 'all games').toHaveText([/^1 m deep, 1 coinvisitor/, /^1 m deep, 1 coinyou/, /^3 m deep/]);
    await expect(rows.last().getByRole('button'), 'Remove of the same game').toBeFocused();

    // WHEN he removes his own game, THEN the page no longer calls it saved, and his next dig saves it again
    await app.removeRow(author, rows.nth(1));
    await saved(author, 'Your saved game is removed. Your next dig saves it again.');
    await numbers(author, '1', '1', '1');
    await dig(author, 1);
    await author.clock.fastForward(2000);
    await saved(author, 'Saved · 2 m deep, 2 coins');

    // WHEN Ada presses Start over twice, quickly, THEN it only asks; a press after that takes her saved game as well
    await button(ada, 'Start over').dblclick();
    await expect(button(ada, 'Press again to start over'), 'question after a double press').toBeVisible();
    await numbers(ada, '3', '3', '1');
    await ada.clock.fastForward(500);
    await button(ada, 'Press again to start over').click();
    await saved(ada, 'New game started.');
    await numbers(ada, '0', '0', '1');
    expect(depths(app), 'stored depths').toEqual([1, 2]);
});

test('the game is saved while the digging still goes on and on leaving; an old tab goes on with the newer game', async ({ app }) => {
    // WHEN the visitor digs without a pause and reloads, THEN the game was saved on the way and nothing is lost
    const page = await app.open({ ...PHONE, now: 0 });
    await ready(page, 'Be the first to dig');
    await page.clock.pauseAt(60_000);
    await dig(page, 5, slowly);
    await expect.poll(() => depths(app), 'stored depth').toEqual([4]);
    await page.reload();
    await numbers(page, '5', '5', '1');

    // WHEN he digs on in a second tab, THEN the first one goes on from there, and hiding the page saves at once
    const second = await app.tab(page);
    await numbers(second, '5', '5', '1');
    await dig(second, 4);
    await numbers(page, '9', '9', '1');
    await dig(page, 1);
    await numbers(second, '10', '10', '1');
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden' }).dispatchEvent(new Event('visibilitychange')); });
    await expect.poll(() => depths(app), 'stored depth').toEqual([10]);

    // WHEN he buys and the browser drops the save of the closing tab, THEN the next visit has the purchase and saves it
    await second.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible' }); });
    await button(second, 'Pickaxe').click();
    const next = await page.context().newPage();
    for (const tab of [page, second]) await tab.close();
    expect(games(app).map((game) => game.power), 'stored pickaxe').toEqual([1]);
    await next.goto(page.url());
    await numbers(next, '10', '0', '2');
    await next.clock.runFor(2000);
    await expect.poll(() => games(app).map((game) => game.power), 'stored pickaxe').toEqual([2]);

    // WHEN one tab starts over right after a dig, THEN the other one does too and nothing brings the old game back
    const other = await app.tab(next);
    await dig(other, 1);
    await button(other, 'Start over').click();
    await other.clock.runFor(500);
    await button(other, 'Press again to start over').click();
    await numbers(next, '0', '0', '1');
    await next.reload();
    await ready(next, 'Be the first to dig');
    await numbers(next, '0', '0', '1');

    // WHEN the visitor's phone digs further while this tab stays in sight, THEN the tab goes on with that game; one started over there stays over here
    const digs = async (tab, times, depth) => {
        await dig(tab, times);
        await tab.clock.runFor(2000);
        await expect.poll(() => depths(app), 'stored depth').toEqual([depth]);
        await numbers(tab, `${depth}`, `${depth}`, '1');
    };
    await digs(next, 1, 1);
    const phone = await app.open({ ...PHONE, now: 0 });
    await numbers(phone, '1', '1', '1');
    await digs(phone, 3, 4);
    await digs(next, 1, 4);
    await button(phone, 'Start over').click();
    await phone.clock.runFor(500);
    await button(phone, 'Press again to start over').click();
    await numbers(phone, '0', '0', '1');
    await digs(phone, 2, 2);
    await digs(next, 1, 2);
});

test('two thumbs at once both count, a finger that scrolls the page digs nothing', async ({ app }) => {
    const page = await app.open(PHONE);
    await ready(page, 'Be the first to dig');

    // WHEN both thumbs hit the rock at once, five times, THEN that is ten digs
    for (let i = 0; i < 5; i += 1) await fingers(page, [rock(page), rock(page)]);
    await numbers(page, '10', '10', '1');

    // WHEN one digs while the other buys, THEN both happen, once each
    await fingers(page, [rock(page), button(page, 'Pickaxe')]);
    await numbers(page, '11', '1', '2');

    // WHEN a finger that starts on the rock scrolls the page, THEN nothing is dug
    await fingers(page, [rock(page)], 40, 80);
    await expect.poll(() => page.evaluate(() => scrollY > 0), 'the page scrolled').toBe(true);
    await dig(page, 1, byKeyboard);
    await numbers(page, '12', '3', '2');
});

test('a refused save keeps the coins and can be tried again; an older save still loads', async ({ app }) => {
    const page = await app.open({ ...PHONE, now: 0, reducedMotion: true });
    await ready(page, 'Be the first to dig');

    // WHEN the server refuses to save, THEN the page says so and keeps the coins
    await app.refuse(page, SAVE, { method: 'PUT', json: { message: 'The server is busy.' } });
    await dig(page, 2);
    await page.clock.fastForward(2000);
    await expect(page.locator('.err'), 'error under Start over').toHaveText('Progress has not been saved. The server is busy.');
    await numbers(page, '2', '2', '1');
    await app.shot('375-light-error');

    // WHEN the visitor leaves, THEN the page asks him first and the server once more
    await app.refuse(page, SAVE, { method: 'PUT', json: { message: 'The server is still busy.' } });
    await Promise.all([page.waitForEvent('dialog').then((dialog) => dialog.dismiss()), page.evaluate(() => { location.reload(); })]);
    await expect(page.locator('.err'), 'the next error').toHaveText('Progress has not been saved. The server is still busy.');

    // WHEN the answer to Retry takes its time, THEN the button says that the press counted, and then the game is saved
    const arrives = await app.hold(page, SAVE, { method: 'PUT' });
    await button(page, 'Retry save').click();
    await expect(button(page, 'Saving…'), 'button until the answer').toBeVisible();
    arrives();
    await saved(page, 'Saved · 2 m deep, 2 coins');
    expect(games(app), 'stored games').toEqual([{ depth: 2, coins: 2, power: 1, taps: 2, lens: 0 }]);

    // WHEN the game was saved before there was a lens and loads slowly, THEN the page says that it loads, and the game goes on
    const old = { depth: 39, coins: 200, power: 1, taps: 19 };
    await page.evaluate(async (game) => (await bp.state()).col('saves').set('slot1', game), old);
    const answers = await app.hold(page, '**/_bp/state/v1');
    await page.reload();
    await page.clock.fastForward(1000);
    await expect(page.locator('#find'), 'news').toHaveText('Loading your game…');
    answers();
    await numbers(page, '39', '200', '1');
    await expect(rock(page), 'page is ready').toBeEnabled();
    await expect(page.locator('#find'), 'news').toHaveText('Every 20th dig hides a gem.');

    // THEN with reduced motion a gem and a new layer move nothing, and the line names what they bring
    expect(await rock(page).evaluate((control) => { control.click(); return document.getAnimations().length; }), 'animations after the dig').toBe(0);
    await expect(page.locator('#find'), 'news').toHaveText('Gem +10! Clay pays 2 per tap.');

    // WHEN the coins buy a pickaxe, THEN each dig brings more and the line no longer names the old pay
    await button(page, 'Pickaxe').click();
    await numbers(page, '40', '201', '4');
    await expect(page.locator('#find'), 'news').toHaveText('Every 20th dig hides a gem.');
    await page.clock.fastForward(2000);
    await expect.poll(() => games(app), 'stored games').toEqual([{ depth: 40, coins: 201, power: 2, taps: 20, lens: 0 }]);
});

test('works inside a frame on another page; a copy without Page data can be played and says that nothing is saved', async ({ app }) => {
    const cave = (await app.open({ ...PHONE, framed: true })).frameLocator('iframe');
    await ready(cave, 'Be the first to dig');
    await app.shot('375-light-framed');
    await dig(cave, 4);
    await saved(cave, 'Saved · 4 m deep, 4 coins');

    // WHEN saving fails once, THEN the page works; for longer, it says when to come back; on a copy that never saves, only that
    const page = await app.visitor('ben', PHONE), note = page.locator('#note');
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await ready(page, '1 player');
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await expect(note, 'short failure').toHaveText('Saving is not available right now. Reload the page or try again later. You can still dig.');
    await app.withoutPageData(page);
    await expect(note, 'no saving at all').toHaveText('This copy does not save games. You can still dig.');
    await dig(page, 2);
    await numbers(page, '2', '2', '1');
    await expect(page.locator('#privacy'), 'line about saving').toBeHidden();
});
