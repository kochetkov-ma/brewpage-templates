import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const NEVER = 'This copy does not collect best runs.', LATER = 'Saving best runs is not available right now. Reload the page or try again later.';
const REFUSED = 'Your best run was not saved. Too many requests. The next game tries again.';
const button = (page, name) => page.getByRole('button', { name });
const stage = (page) => page.locator('#stage');
const values = (app, list) => app.entries(list).map((entry) => entry.value);
const board = (page, rows) => expect(page.locator('#top0 li'), 'leaderboard of the quick game').toHaveText(rows, { useInnerText: true });
const status = (page, text) => expect(page.locator('#status'), 'notice in the menu').toHaveText(text);

// The clock stands still and the dice always fall the same way: a run is the same on every machine, however slow.
async function open(app, { luck = 0.5, ...options } = {}) {
    const page = await app.open({ ...options, now: 0 });
    await page.addInitScript((number) => { Math.random = () => number; }, luck);
    await page.clock.pauseAt(60_000);
    await page.reload();
    return page;
}

// Play opens last, the number of best runs comes with the saved ones: with both the page is ready.
async function ready(page, runs) {
    await expect(button(page, 'Quick game'), 'page is ready').toBeEnabled();
    await expect(page.locator('#players'), 'best runs so far').toHaveText(runs);
}

async function start(page, game, press = (control) => control.click()) {
    await press(button(page, game));
    await expect(stage(page), 'the game runs').toHaveAttribute('data-mode', 'play', { timeout: 15_000 });
    await rest(page);
}

// So many seconds of the game pass at once: its own loop without the picture. Stops where the run ends.
const pass = (page, seconds) => stage(page).evaluate((_, time) => {
    for (let left = time * 60; left > 0 && mode === 'play'; left -= 1) {
        steer(TICK);
        step(g, TICK).forEach(happen);
    }
    hud();
}, seconds);

// Each new screen is deaf to presses for 0.7 seconds, they were meant for the one before.
const rest = (page) => stage(page).page().clock.fastForward(800);
// From now on the server takes no quick game of this page.
const refuse = (page) => page.route('**/board/me', (route) => (route.request().method() === 'GET' ? route.fallback() : route.fulfill({ status: 429, json: { message: 'Too many requests.' } })));

// Somebody signs in or out in another tab of this browser and, with comeBack, turns to this one, which is not loaded again.
const become = (page, visitor) => page.evaluate((it) => fetch('/_bp/dev/api/as', { method: 'POST', body: JSON.stringify({ visitor: it }) }), visitor);
// Who has signed in is asked for a name once; Back is an answer too.
const field = (page) => page.getByLabel('Your name on the leaderboard');
const noName = (page) => expect(field(page), 'question for a name after a sign-in').toBeFocused().then(() => button(page, 'Back').click());
const comeBack = (page, visitor) => become(page, visitor).then(() => page.evaluate(() => dispatchEvent(new Event('focus'))));

async function lose(page, points, notice = 'Best run saved.') {
    await pass(page, 120);
    await expect(page.locator('#result'), 'points').toHaveText(points);
    await status(page, notice);
    await rest(page);
}

// A careful keeper on the page's own rules, without the picture: the most pressing fog first, each by its best lamp.
// Plays `game` (seed, width of the sea, first level), without it the one on the screen; gives the level it reached.
const keep = (page, to, game) => stage(page).evaluate((_, [goal, given]) => {
    const run = given ? newGame(...given) : g, kind = (f) => run.cast[f.kind];
    const left = (f) => (f.r - ROCK) / kind(f).speed / tempo(run); // seconds until it takes a flame
    const best = (f) => LAMPS.reduce((top, _lamp, i) => (i < lamps(run) && kind(f).burn[i] > kind(f).burn[top] ? i : top), 0);
    const haste = (f) => 1 / Math.max(0.2, left(f) - strength(run, f) / Math.max(0.3, heat(run, best(f), f)));
    for (let n = 0, target = null; !run.over && run.night < goal && n < 36_000 * goal; n += 1) {
        if (n % 3 === 0) {
            const next = least(run.fog, (f) => -haste(f) * (f === target ? 1.5 : 1)), near = Math.min(99, ...run.fog.map(left)), heart = run.boss?.open && near > 2;
            target = heart ? run.boss : next;
            if (target) lamp(run, heart ? target.weak : best(target));
            if (near < 1.2) flare(run);
            if (given) for (const i of [0, 1, 2, 3]) buy(run, i);
            sail(run);
        }
        if (target) run.aim = inside(run, target.a);
        step(run, TICK).forEach((news) => given || happen(news));
    }
    if (!given) hud();
    return run.night;
}, [to, game]);

const thumbs = (page) => page.context().newCDPSession(page).then((browser) => (type, ...points) => browser.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) }));

// How much brighter than what is lost the eye sees what is left, as drawn: first the flames, then the bar. 1 = no difference.
const contrasts = async (page) => page.evaluate(async (png) => {
    const image = Object.assign(new Image(), { src: `data:image/png;base64,${png}` }), pen = new OffscreenCanvas(innerWidth, innerHeight).getContext('2d'), bar = $('dawn');
    await image.decode().then(() => pen.drawImage(image, 0, 0));
    const light = (el, part) => {
        const { x, y, width, height } = el.getBoundingClientRect(), dot = pen.getImageData(x + width * part, y + height / 2, 1, 1).data;
        return [0.2126, 0.7152, 0.0722].reduce((sum, share, i) => sum + share * ((dot[i] / 255 + 0.055) / 1.055) ** 2.4, 0.05);
    };
    return [light(flames[0], 0.5) / light(flames[2], 0.5), light(bar, bar.value * 0.9) / light(bar, (1 + bar.value) / 2)];
}, (await page.screenshot()).toString('base64'));

// How many of the places to build on lie under the shop.
const covered = (page) => stage(page).evaluate(() => {
    follow(9);
    const shop = $('shop').getBoundingClientRect(), { x, y, width, height } = sea.getBoundingClientRect();
    return [...ROCKS.map((_, i) => site(g, false, i)), ...REEFS.map((_, i) => site(g, true, i))].filter((place) => {
        const [across, away] = xz(place), at = new T.Vector3(across, 1, away).project(V.cam);
        return x + (at.x + 1) / 2 * width < shop.right && y + (1 - at.y) / 2 * height > shop.top;
    }).length;
});

// How many prices lie under the key of their card, which is drawn for a mouse.
const underKeys = (cards) => cards.evaluateAll((all) => all.filter((el) => {
    const card = el.getBoundingClientRect(), price = el.querySelector('.coins').getBoundingClientRect(), key = getComputedStyle(el, '::after');
    return price.right > card.right - el.clientLeft - parseFloat(key.right) - parseFloat(key.width) && price.top < card.top + el.clientTop + parseFloat(key.top) + parseFloat(key.height);
}).length);

// How many of the lamps and Flare lie over the lighthouse and its rock on a night with every lamp, for either thumb.
const onRock = (page) => stage(page).evaluate(() => {
    const { shop, night } = g;
    Object.assign(g, { shop: null, night: 2 });
    hud();
    follow(9);
    Object.assign(g, { shop, night });
    const { x, y, width, height } = sea.getBoundingClientRect(), points = [[0, 9, 0], ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [ROCK * Math.cos(i * TAU / 8), 0, ROCK * Math.sin(i * TAU / 8)])].map((at) => new T.Vector3(...at).project(V.cam));
    const across = points.map((at) => x + (at.x + 1) / 2 * width), down = points.map((at) => y + (1 - at.y) / 2 * height);
    return ['left', 'right'].map((side) => {
        stage.dataset.side = side;
        return [...pads, $('flare')].map((el) => el.getBoundingClientRect()).filter((box) => box.width && box.left < Math.max(...across) && box.right > Math.min(...across) && box.top < Math.max(...down) && box.bottom > Math.min(...down)).length;
    });
});

// The hand on the light: without one the same runs bring 140 and 110 points.
const byTouch = {
    by: 1, device: 'on a phone', points: '200', chain: 4, press: (control) => control.tap(),
    turn: (page, touch) => touch('touchStart', [150, 400]).then(() => touch('touchMove', [230, 400])).then(() => pass(page, 2)).then(() => touch('touchEnd')),
};
const byKeyboard = {
    by: 2, device: 'on a computer', points: '20', chain: 1, press: (control) => control.press('Enter'),
    turn: (page) => page.keyboard.down('ArrowRight').then(() => pass(page, 0.5)).then(() => page.keyboard.up('ArrowRight')),
};

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: a quick game is played, its run is saved and stands on the leaderboard`, async ({ app }) => {
        // GIVEN a page nobody has played on, which has not loaded the 3D engine
        const page = await open(app, { width, theme }), engine = [];
        page.on('request', (request) => { if (request.url().includes('/three/')) engine.push(request.url()); });
        await ready(page, 'Be the first keeper');
        expect(engine, 'the engine before a game').toEqual([]);
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor starts a quick game, turns the light and then lets the fog come, THEN the run ends and is saved
        await start(page, 'Quick game', act.press);
        expect(engine.length, 'the engine is asked for once').toBe(1);
        await expect(page.locator('footer'), 'the page below a running game').toBeHidden();
        await act.turn(page, await thumbs(page));
        await lose(page, act.points);
        await expect(page.locator('#sum'), 'line below the points').toHaveText(`New best! Night 1, longest chain ${act.chain}.`);
        await app.shot(`${width}-${theme}-done`);
        expect(values(app, 'board'), 'stored runs').toEqual([{ best: Number(act.points), night: 1, tag: 512, by: act.by }]);

        // THEN a reload finds the sound still off and the run again, in the menu and as the visitor's own on the leaderboard
        await act.press(button(page, 'Mute'));
        await page.reload();
        await expect(button(page, 'Mute'), 'sound off after a reload').toHaveAttribute('aria-pressed', 'true');
        await ready(page, '1 best run');
        await expect(page.locator('#best'), 'best runs').toHaveText(`Your best: quick game ${act.points}`);
        await act.press(page.getByRole('link', { name: 'About', exact: true }));
        await expect(page.locator('footer'), 'the page below, out of a game').toBeInViewport({ ratio: 1 });
        await act.press(button(page, 'Leaderboard'));
        await expect(page.getByRole('heading', { name: 'Leaderboard' }), 'top of the leaderboard').toBeInViewport({ ratio: 1 });
        await board(page, [`1 Lucky Otter Night 1 ${act.points}`]);
        await expect(page.locator('#top0 [aria-current=true]').getByRole('img'), 'where it was played').toHaveAccessibleName(act.device);
    });
}

test('no level is impossible', async ({ app }) => {
    const page = await open(app), impossible = [];
    // WHEN a careful keeper has five tries at each level, on a phone and on a wide screen, THEN one of them holds until sunrise
    for (const span of [0.5, 0.95]) for (const level of [...Array(60).keys(), 500, 5000, 50_000]) {
        let seed = 1;
        while (seed <= 5 && await keep(page, level + 1, [seed, span, level]) <= level) seed += 1;
        if (seed > 5) impossible.push({ span, level });
    }
    expect(impossible, 'levels nobody holds').toEqual([]);
});

test('a voyage: one night, the shop by day, and it goes on after the player has left', async ({ app }) => {
    test.slow(); // The 3D engine starts three times and draws without a graphics card: on a busy machine that takes its time.
    const page = await open(app, { width: 375 });
    page.context().setDefaultTimeout(15_000);
    const tower = button(page, 'Lantern tower'), flames = page.locator('#flames'), tonight = (tab) => expect(tab.locator('#tonight'), 'line above the cards');

    // GIVEN a first night held, WHEN a second tab is opened, THEN the best run is there: dawn has kept it, not the end of a tab
    await start(page, 'Play');
    await keep(page, 1).then(() => rest(page));
    const second = await page.context().newPage();
    await second.goto(page.url());
    await expect(second.locator('#best'), 'best runs').toHaveText('Your best: voyage 7,105');

    // WHEN the voyage goes on there and a card gets a double press, THEN it is bought once, the day goes on, and the first tab lets go
    await start(second, 'Continue voyage').then(() => rest(second)).then(() => pass(second, 1)); // in its first moments no press ends a day
    for (const _ of ['once', 'twice']) await button(second, 'Lantern tower').press('Enter').then(() => second.clock.runFor(100));
    await tonight(second).toBeVisible();
    await tonight(second).toHaveText('Lantern tower bought, 31 coins left');
    await status(page, 'This voyage went on in another tab.');
    await second.close();

    // WHEN "Start a new voyage" gets a double press in the first tab, THEN it only asks, and the voyage goes on in the same day:
    // the card bought in the other tab is paid, the next one is too dear: marked as disabled, it still says why
    await rest(page);
    await button(page, 'Start a new voyage').dblclick();
    await expect(button(page, 'Give up day 1?'), 'question').toBeVisible();
    await expect(button(page, 'Continue voyage'), 'the voyage left behind').toContainText('Day 1, 31 coins');
    await start(page, 'Continue voyage').then(() => rest(page));
    await expect(tower, 'the card bought there').toContainText('bought');
    await button(page, 'Hotter light').tap({ force: true });
    await tonight(page).toHaveText('9 more coins for: Hotter light');

    // WHEN Enter on the bought card has started the night and one thumb holds the light, THEN the other one changes the lamp at once
    await pass(page, 1).then(() => tower.press('Enter'));
    await pass(page, 5);
    await expect(tower, 'the shop at night').toBeHidden();
    const touch = await thumbs(page), wide = button(page, 'Wide lamp'), light = [150, 300], { x, y } = await wide.boundingBox();
    await touch('touchStart', light).then(() => touch('touchStart', light, [x + 20, y + 20]));
    await pass(page, 0.1);
    await expect(wide, 'the lamp under the second thumb').toHaveAttribute('aria-pressed', 'true');
    await touch('touchEnd');
    await page.evaluate(() => { g.chain = 12; hud(); });
    await expect(page.locator('#streak'), 'length of a chain past ×8').toHaveText('Chain 12');

    // WHEN a flame is lost, THEN it is told from the lit ones, and the bar from its rest: at dusk, at midnight, at dawn and beside a boss
    await pass(page, 6);
    await expect(flames, 'flames').toHaveAccessibleName('Flames: 2 of 3');
    for (const scene of [() => { g.safe = g.fog.length = 0; g.part = 0.1; }, () => { g.part = 0.5; }, () => { g.part = 0.9; }, () => { rise(g); g.boss.life /= 2; step(g, TICK); }]) {
        await page.evaluate(scene);
        await page.clock.runFor(100);
        expect((await contrasts(page)).filter((ratio) => ratio < 3), `flames or bar under 3:1 after ${scene}`).toEqual([]);
    }

    // WHEN the tab is left, THEN the game waits and says so, and starting that day again brings no flame back
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await expect(page.locator('#waits'), 'price of leaving').toHaveText('Leave when you like: the voyage goes on from its last dawn. Lost flames stay lost.');
    await page.reload().then(() => start(page, 'Continue voyage'));
    await expect(flames, 'flames').toHaveAccessibleName('Flames: 2 of 3');

    // WHEN the light goes out, THEN the run is saved on the leaderboard of voyages, and the next voyage is a new one
    await pass(page, 1).then(() => button(page, 'Start the night').tap());
    await lose(page, '7,980');
    expect(values(app, 'voyage').map(({ best, night, by }) => [best, night, by]), 'stored voyages, on a phone though nobody touched the light since Continue').toEqual([[7980, 2, 1]]);
    await button(page, 'Menu').tap();
    await expect(button(page, 'Play'), 'the next voyage').toHaveText('PlayA voyage: collect coins, build up your light');

    // WHEN the storage of the browser is full and the server takes no run either, THEN the page promises the next try only for as long as it stays open
    await page.evaluate(() => { for (let n = 2 ** 23; n >= 1; n /= 2) try { localStorage.setItem(n, 'x'.repeat(n)); } catch { /* full for this length */ } });
    app.expectError(/status of 429/);
    await refuse(page).then(() => start(page, 'Quick game')).then(() => lose(page, '140', `${REFUSED.slice(0, -1)} while this page stays open.`));
});

test('guests and signed-in players share a leaderboard, the author removes a run', async ({ app }) => {
    // GIVEN Ada plays as a guest and the save of her run is refused, THEN the page says why, and the end of the next run saves the better one
    const phone = { width: 375, theme: 'light' };
    const ada = await open(app, { ...phone, visitor: 'ada', luck: 0.1 });
    await ready(ada, 'Be the first keeper');
    app.expectError(/status of 429/);
    await refuse(ada);
    await start(ada, 'Quick game');
    await lose(ada, '240', REFUSED);
    await app.shot('375-light-error');
    await ada.unroute('**/board/me').then(() => start(ada, 'Play again')).then(() => lose(ada, '240'));
    await expect(ada.locator('#sum'), 'this run first, then the best').toHaveText(/^Night 1, longest chain \d+\.\sYour best: 240\.$/);

    // WHEN Ben, signed in to BrewPage, leaves a game that is not saved and another tab saves a new name, THEN his points still wait for him
    const ben = await open(app, { ...phone, visitor: 'ben', luck: 0.7 }), second = await ben.context().newPage(), best = ben.locator('#best');
    const sign = (signedIn) => become(ben, { name: 'ben', signedIn }).then(() => ben.reload()).then(() => ready(ben, '1 best run'));
    await sign(true).then(() => noName(ben));
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await refuse(ben);
    await second.goto(ben.url());
    await start(ben, 'Quick game').then(() => pass(ben, 12)).then(() => button(ben, 'Pause').tap());
    await status(ben, REFUSED);
    // WHEN he leaves full screen, scrolls down and goes on, THEN the stage is back from its top
    await ben.evaluate(() => document.exitFullscreen().then(() => scrollTo(0, 200)));
    await start(ben, 'Continue');
    await expect(button(ben, 'Pause'), 'the top of the stage after scrolling in the pause').toBeInViewport({ ratio: 1 });
    await button(second, 'Leaderboard').click().then(() => button(second, 'New name').click());
    await ben.reload();
    await expect(best, 'his points').toHaveText('Your best: quick game 260');

    // WHEN he signs out, THEN the next guest gets none of them; WHEN he is back and plays on, THEN his run is the second
    await sign(false);
    await expect(best, 'points of the next guest').toHaveText('');
    await ben.unroute('**/board/me').then(() => sign(true)).then(() => noName(ben));
    await start(ben, 'Quick game').then(() => lose(ben, '370'));
    await expect(ben.locator('#players'), 'best runs with his').toHaveText('2 best runs');

    // WHEN he types a name, THEN the ring around the field covers nothing; WHEN he turns to the leaderboard, THEN what was wrong with the name is gone
    await button(ben, 'Use my own name').click().then(() => ben.evaluate(() => document.exitFullscreen()));
    for (const width of [320, 375]) {
        await ben.setViewportSize({ width, height: 812 });
        const [name, field, save] = await Promise.all(['#name', '#mine', '#save'].map((id) => ben.locator(id).boundingBox()));
        expect([name.y + name.height > field.y - 6, field.x + field.width + 6 > save.x], `name and Save under the ring at ${width} px`).toEqual([false, false]);
    }
    await ben.keyboard.type('!').then(() => button(ben, 'Save').click());
    await status(ben, '2 to 16 letters or digits, please.');
    await button(ben, 'Leaderboard').click();
    await status(ben, '');
    await button(ben, 'Use my own name').click();
    await ben.getByLabel('Your name on the leaderboard').fill('Ben of the Rock').then(() => ben.keyboard.press('Enter'));
    await status(ben, 'Name saved.');
    await board(ben, ['1 Ben of the Rock Night 1 370', '2 Clever Lobster Night 1 240']);

    // WHEN the author opens the page, THEN both runs are listed, the newest first
    const author = await app.owner({ ...phone, now: Date.now() }), rows = author.locator('#owner-list li');
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(rows, 'all runs').toHaveText([/^Ben of the Rock \(\w{6}\), quick game 370, Night 1Remove$/, /^Clever Lobster \(\w{6}\), quick game 240, Night 1Remove$/]);
    // WHEN BrewPage's line comes and goes, THEN the rows and Remove have their lines
    await author.addScriptTag({ url: 'https://brewpage.app/js/state-account.js' }).then(() => showLine(author, 'guest'));
    const edges = () => rows.first().evaluate((row) => [row, row.querySelector('button')].map((el) => getComputedStyle(el).borderTop));
    await expect.poll(edges, 'line above a row, outline of Remove').toEqual(['1px solid rgb(165, 182, 190)', '1px solid rgb(165, 182, 190)']);
    await author.getByLabel('BrewPage', { exact: true }).getByRole('button', { name: 'Hide' }).click();
    await app.shot('375-light-author');

    // WHEN Remove is pressed twice at once, THEN it only asks, and 4 seconds later the question is gone and both runs are there;
    // WHEN the second press, half a second later, cannot reach the server, THEN the row says why; the next try removes that run only
    await button(rows.last(), 'Remove').dblclick();
    await expect(button(rows.last(), 'Sure?'), 'question').toBeEnabled();
    await author.clock.fastForward(4_000);
    await expect(rows, 'runs left').toHaveText([/^Ben .*Remove$/, /^Clever .*Remove$/]);
    const press = (name) => button(rows.last(), name).click(), removeLast = () => press('Remove').then(() => author.clock.fastForward(500)).then(() => press('Sure?'));
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.context().setOffline(true);
    await removeLast();
    await expect(rows.last(), 'reason in the row').toHaveText(/Night 1RemoveCouldn't reach BrewPage. Check your connection and try again.$/);
    await author.context().setOffline(false);
    await removeLast();
    await expect(rows, 'runs left').toHaveText([/^Ben of the Rock/]);
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(button(rows.last(), 'Remove'), 'the next Remove').toBeFocused();
    await expect(author.locator('#players'), 'best runs left').toHaveText('1 best run');
    expect(['board', 'board-named'].map((list) => values(app, list).length), 'stored runs of guests, of players').toEqual([0, 1]);

    // WHEN Ben takes another name, THEN the author's list follows
    await button(ben, 'New name').click();
    await expect.poll(() => values(app, 'board').map(({ tag, best }) => [tag, best]), 'stored under the new name').toEqual([[716, 370]]);
    await Promise.all([author.waitForResponse(/_stats/), author.clock.fastForward(7_000)]);
    await expect(rows, 'the same run').toHaveText([/^Quick Seahorse/]);

    // WHEN there are more runs than one page of them, THEN Show more brings the rest
    const { origin } = new URL(author.url());
    for (let i = 1; i <= 55; i += 1) {
        const headers = { cookie: `bp-dev-v=v:guest${i}`, origin, 'x-bp-state': '1', 'content-type': 'application/json' }, body = JSON.stringify({ best: 100 * i, night: 1, tag: 0, by: 1 });
        await fetch(`${origin}/_bp/state/v1/board/me`, { method: 'PUT', headers, body });
    }
    await author.reload();
    await expect(rows, 'first page of runs').toHaveCount(50);
    await button(author, 'Show more').click();
    await expect(rows, 'all runs').toHaveCount(56);
    await expect(button(rows.nth(50), 'Remove'), 'the first new row').toBeFocused();
    await expect(button(author, 'Show more'), 'more runs').toBeHidden();

    // WHEN Ben, now below the first ten, opens the name field on a low phone and is refused a name, THEN field and answer stand clear of Back
    await ben.setViewportSize({ width: 375, height: 553 });
    await button(ben, 'Back').click().then(() => button(ben, 'Leaderboard').click());
    await expect(ben.locator('#top0 li'), 'the first ten and his own run').toHaveCount(11);
    const underBack = async (id) => {
        const [box, back] = await Promise.all([id, '#back'].map((one) => ben.locator(one).boundingBox()));
        return box.y + box.height > back.y - 8;
    };
    await button(ben, 'Use my own name').click();
    expect(await underBack('#typed'), 'the name field under Back or its shade').toBe(false);
    await ben.keyboard.type('!').then(() => button(ben, 'Save').click());
    await status(ben, '2 to 16 letters or digits, please.');
    expect(await underBack('#status'), 'the answer under Back or its shade').toBe(false);

    // WHEN the save of a better run is done only after he has opened the leaderboard, THEN he still sees it from its top
    const release = await app.hold(ben, '**/board/me', { method: 'PUT' });
    await button(ben, 'Back').click().then(() => start(ben, 'Play again')).then(() => ben.evaluate(() => { g.score = 1_000; }));
    await lose(ben, '1,310', '').then(() => button(ben, 'Leaderboard').click());
    await expect(ben.locator('#top0 li'), 'the first ten and his own run').toHaveCount(11);
    release();
    await status(ben, 'Best run saved.');
    await expect(ben.getByRole('heading', { name: 'Leaderboard' }), 'top of the leaderboard after the save').toBeInViewport({ ratio: 1 });
});

// The local server has no sign-in of its own: the tab BrewPage opens is answered here, and what ends in it is a visitor who is signed in.
const answerSignIn = (page) => page.route('**/_bp/state/v1/_account/start', (route) => route.fulfill({ json: { url: new URL('/_bp/dev/', route.request().url()).href } }));
const signInTab = async (page) => {
    const [tab] = await Promise.all([page.waitForEvent('popup'), button(page, 'Sign in to use my own name').click()]);
    await tab.waitForURL('**/_bp/dev/');
    return tab;
};

test('a guest signs in: every tab asks for a name once, and a name typed before the first run waits for it', async ({ app }) => {
    // GIVEN a guest on a phone, WHEN she signs in from the leaderboard, THEN the tab that ends the sign-in as the game asks for her name, and so does the one she left
    const first = await open(app, { width: 375, visitor: 'fay' });
    await ready(first, 'Be the first keeper');
    await answerSignIn(first).then(() => button(first, 'Leaderboard').click());
    const second = await signInTab(first);
    await become(second, { name: 'fay', signedIn: true }).then(() => second.goto(first.url()));
    await expect(field(second), 'name field in the tab of the sign-in').toBeFocused();
    await first.evaluate(() => dispatchEvent(new Event('focus')));
    await expect(field(first), 'name field in the tab she left').toBeFocused();

    // WHEN she types a name and has no run yet, THEN the page says when it counts, and a reload keeps it and asks no more
    await field(second).fill('Early Bird').then(() => second.keyboard.press('Enter'));
    await status(second, 'Your name goes on the leaderboard with your first run.');
    await second.reload().then(() => ready(second, 'Be the first keeper'));
    await expect(second.locator('#name'), 'her name after a reload').toHaveText('Early Bird');
    await expect(field(second), 'name field after an answer').toBeHidden();

    // WHEN her first run ends in the other tab, THEN it stands on the leaderboard under that name
    await button(first, 'Back').click().then(() => start(first, 'Quick game')).then(() => lose(first, '140'));
    await button(first, 'Leaderboard').click().then(() => board(first, ['1 Early Bird Night 1 140']));

    // WHEN she signs in on another device, THEN her name is known there and nobody asks for it
    const other = await open(app, { visitor: 'gus' });
    await comeBack(other, { name: 'fay', signedIn: true });
    await expect(other.locator('#name'), 'her name on the other device').toHaveText('Early Bird');
    await expect(other.locator('#best'), 'her best run there').toHaveText('Your best: quick game 140');
    await expect(field(other), 'name field on the other device').toBeHidden();

    // WHEN she signs out and the next guest comes, THEN neither her name nor her run is there
    await become(first, { name: 'hal', signedIn: false }).then(() => first.reload()).then(() => ready(first, '1 best run'));
    await expect(first.locator('#best, #name'), 'best runs and name of the next guest').toHaveText(['', 'Lucky Otter']);
});

test('the question for a name keeps out of a game and of a page in a frame, a blocked sign-in says so', async ({ app }) => {
    // GIVEN a copy on which BrewPage shows no line of its own, WHEN the browser blocks the tab, THEN the game says so, and the next press opens it
    const page = await open(app, { width: 375, visitor: 'ida' });
    await page.route('**/_bp/state/v1', async (route) => {
        const response = await route.fetch();
        await route.fulfill({ response, json: { ...await response.json(), accountOffer: false } });
    });
    await page.reload().then(() => ready(page, 'Be the first keeper')).then(() => button(page, 'Leaderboard').click());
    await answerSignIn(page);
    await page.evaluate(() => { window.unblock = ((real) => () => { window.open = real; })(window.open); window.open = () => null; });
    await button(page, 'Sign in to use my own name').click();
    await status(page, 'The sign-in tab was blocked. Allow it and press again.');
    await page.evaluate(() => unblock());
    const tab = await signInTab(page);
    await status(page, 'Finish signing in in the new tab, then come back.');

    // WHEN she comes back signed in and starts a game before the page has read who she is, THEN the game goes on, and the question comes when it is over
    const answer = await app.hold(page, '**/board/me', { method: 'GET' });
    await button(page, 'Back').click();
    await comeBack(tab, { name: 'ida', signedIn: true }).then(() => page.evaluate(() => dispatchEvent(new Event('focus'))));
    await status(page, '');
    await start(page, 'Quick game').then(answer);
    await expect.poll(() => page.evaluate(() => hasRead), 'the page knows who plays').toBe(true);
    await expect(field(page), 'name field during the game').toBeHidden();
    await pass(page, 120).then(() => rest(page));
    await expect(field(page), 'name field when the game is over').toBeFocused();
    await field(page).fill('Ida').then(() => page.keyboard.press('Enter'));
    await status(page, 'Name saved.');

    // GIVEN the same page in a frame, WHEN a guest signs in there, THEN she is asked; WHEN the frame loads again, THEN it takes no focus
    const outer = await open(app, { visitor: 'joy', framed: true }), game = outer.frameLocator('iframe');
    await ready(game, '1 best run');
    const inner = outer.frames().find((frame) => frame.parentFrame());
    await comeBack(inner, { name: 'joy', signedIn: true });
    await expect(field(game), 'name field in a frame that saw the sign-in').toBeVisible();
    await outer.reload().then(() => ready(game, '1 best run'));
    await expect.poll(() => game.locator('html').evaluate(() => hasRead && s.identity), 'the frame knows who plays').toBe('account');
    await expect(field(game), 'name field in a frame that has just loaded').toBeHidden();
});

// A run and a name somebody has from another device.
const give = (page, name, value) => {
    const { origin } = new URL(page.url()), headers = { cookie: `bp-dev-v=m:${name}`, origin, 'x-bp-state': '1', 'content-type': 'application/json' };
    return fetch(`${origin}/_bp/state/v1/board-named/me`, { method: 'PUT', headers, body: JSON.stringify({ night: 1, tag: 0, by: 1, ...value }) });
};

for (const [guest, first, rows] of [
    ['a better run', 5_000, ['1 Lucky Otter Night 1 5,140', '2 Ann Stone Night 1 140']],
    ['a lower run', 0, ['1 Ann Stone Night 1 640', '2 Lucky Otter Night 1 140']],
]) {
    test(`a guest with ${guest} signs in as somebody who has a name: one row under that name, in the leaderboard that stays open`, async ({ app }) => {
        // GIVEN Ann has a name and a run from another device, and a guest plays here, whose run BrewPage hands over to her at the sign-in
        const best = Math.max(first, 500) + 140, ann = await open(app, { width: 375, visitor: 'ann' });
        await ready(ann, 'Be the first keeper').then(() => score(ann, 'Quick game', first)).then(() => lose(ann, (first + 140).toLocaleString('en')));
        const named = { best: first ? 140 : 640, name: 'Ann Stone' };
        await give(ann, 'ann', named);
        expect(runs(app), 'runs before the sign-in').toEqual([[[first + 140, undefined]], [[named.best, 'Ann Stone']]]);
        await button(ann, 'Leaderboard').click().then(() => board(ann, rows));

        // WHEN she signs in there, THEN the leaderboard on the screen shows her better run under her name, and nothing else
        await comeBack(ann, { name: 'ann', signedIn: true });
        await board(ann, [`1 Ann Stone Night 1 ${best.toLocaleString('en')}`]);
        expect(runs(app), 'saved runs').toEqual([[], [[best, 'Ann Stone']]]);
        await expect(ann.locator('#name, #best'), 'best run and name in the menu').toHaveText([`Your best: quick game ${best.toLocaleString('en')}`, 'Ann Stone']);
        await expect(field(ann), 'question for a name').toBeHidden();
    });
}

test('the author on an address where BrewPage keeps the lists of all players closed sees what a player sees', async ({ app }) => {
    // GIVEN the author view stands on the page
    const page = await app.owner({ width: 375 }), refusal = "Only the page's owner can do this.";
    await expect(page.getByText('No players yet.'), 'list of the author').toBeVisible();

    // WHEN Page data still knows the author but refuses the whole lists, THEN neither the author view nor the refusal stands there
    await page.evaluate((message) => {
        const list = (col) => ({ all, ...more } = {}) => (all ? Promise.reject(Object.assign(new Error(message), { code: 'not_owner' })) : col.list(more));
        cols = cols.map((two) => two.map((col) => ({ ...col, list: list(col) })));
        return showOwner();
    }, refusal);
    await expect(page.getByText(refusal), 'refusal').toBeHidden();
    await expect(page.locator('#owner-strip'), 'line about the author view').toBeHidden();
    await expect(page.locator('#owner-box'), 'author view').toBeHidden();
    await button(page, 'Leaderboard').click().then(() => expect(page.locator('#top0'), 'leaderboard').toHaveText('No runs yet'));
});

// The author has turned visitor sign-in on: the server takes a name only from who is signed in to this page, `it.user`.
async function ownSignIn(app, page) {
    const it = { user: null };
    await page.route('**/_bp/state/v1', async (route) => {
        const response = await route.fetch();
        await route.fulfill({ response, json: { ...await response.json(), signIn: true, role: it.user ? 'user' : 'visitor', user: it.user } });
    });
    await page.route('**/board-named/me', (route) => (it.user || route.request().method() === 'GET' ? route.fallback()
        : route.fulfill({ status: 403, json: { status: 403, code: 'STATE_ACCOUNT_REQUIRED', message: 'Sign in to BrewPage to save here.' } })));
    return it;
}
const person = (name) => ({ id: `u_${name}`, nickname: `anon-${name}`, nicknameAuto: true, grants: {} });
const runs = (app) => ['board', 'board-named'].map((list) => values(app, list).map(({ best, name }) => [best, name]));
// A quick game that starts with so many points.
const score = (page, game, points) => start(page, game).then(() => page.evaluate((number) => { g.score = number; }, points));

// How far below BrewPage's sign-in line, or the top edge, the points of a paused game begin, and what of its numbers lies under that line.
const numbers = (page, line) => line.evaluateAll((lines) => {
    const box = (id) => $(id).getBoundingClientRect(), seen = lines.filter((el) => el.checkVisibility({ visibilityProperty: true })).map((el) => el.getBoundingClientRect());
    const under = ['score', 'night', 'dawn', 'coins', 'flames'].filter((id) => seen.some((bar) => box(id).left < bar.right && box(id).right > bar.left && box(id).top < bar.bottom && box(id).bottom > bar.top));
    return { lines: seen.length, gap: Math.round(box('score').top - Math.max(0, ...seen.map((bar) => bar.bottom))), under };
});
// The local server shows no line of its own: BrewPage's script draws it here as on a published page.
const showLine = (page, view) => page.evaluate((it) => __bpStateAccount.show({ s: {}, shut: () => __bpStateAccount.show(null, '') }, it), view);
for (const [kind, view, leave] of [
    ['the offer to a guest, until it slides away', 'offer', (page) => page.clock.fastForward(13_000)],
    ['the sign-in of the page itself, until it is closed', 'guest', (_, line) => line.getByRole('button', { name: 'Hide' }).click()],
]) {
    test(`on a phone the numbers of a paused voyage make room for ${kind}`, async ({ app }) => {
        // GIVEN a page with that line and the second night of a voyage
        const page = await open(app, { width: 375, visitor: 'lea' }), line = page.getByLabel('BrewPage', { exact: true }), shown = (what) => expect.poll(() => numbers(page, line), what);
        await page.addScriptTag({ url: 'https://brewpage.app/js/state-account.js' }).then(() => showLine(page, view));
        await ready(page, 'Be the first keeper').then(() => start(page, 'Play')).then(() => keep(page, 1)).then(() => rest(page));
        await button(page, 'Start the night').click().then(() => pass(page, 5));
        await expect(page.locator('#night'), 'night').toHaveText('Night 2');
        await shown('the running game').toEqual({ lines: 0, gap: 12, under: [] });

        // WHEN the game is paused, THEN the numbers stand below the line; WHEN the line goes, THEN they are at the top again, in the next pause too
        await button(page, 'Pause').tap();
        await shown('the pause with the line').toEqual({ lines: 1, gap: 8, under: [] });
        await rest(page).then(() => leave(page, line));
        await shown('the pause without the line').toEqual({ lines: 0, gap: 12, under: [] });
        await start(page, 'Continue').then(() => button(page, 'Pause').tap());
        await shown('the next pause').toEqual({ lines: 0, gap: 12, under: [] });

        // WHEN the line comes during a pause, as after the first saved run, THEN the numbers make room too
        await showLine(page, view);
        await shown('the line that came later').toEqual({ lines: 1, gap: 8, under: [] });
    });
}

for (const [next, answer, saved, rows] of [
    ['kim', (page) => page.keyboard.press('Enter').then(() => status(page, 'Name saved.')).then(() => button(page, 'Back').click()), [[], [[1_140, 'Kim']]], ['1 Kim Night 1 1,140']],
    ['bob', (page) => button(page, 'Back').click(), [[[1_140, undefined]], []], ['1 Lucky Otter Night 1 1,140']],
]) {
    test(`a copy with a sign-in of its own: a refused name costs no run, and is only proposed when ${next} signs in there`, async ({ app }) => {
        // GIVEN Kim is signed in to BrewPage but not yet on this page
        const page = await open(app, { width: 375, visitor: 'kim' }), it = await ownSignIn(app, page);
        app.expectError(/status of 403/);
        await ready(page, 'Be the first keeper').then(() => become(page, { name: 'kim', signedIn: true })).then(() => page.reload()).then(() => ready(page, 'Be the first keeper'));
        await expect(field(page), 'question for a name after a sign-in').toBeFocused();
        await field(page).fill('Kim').then(() => page.keyboard.press('Enter'));
        await status(page, 'Your name goes on the leaderboard with your first run.');

        // WHEN the name is refused after each run, THEN the page says so, every run is saved without it, and the button offers the sign-in
        const refused = 'Your name was not saved. Sign in to this page with your BrewPage account. The next game tries again.';
        await button(page, 'Back').click().then(() => start(page, 'Quick game')).then(() => lose(page, '140', refused));
        expect(runs(app), 'first run without the name').toEqual([[[140, undefined]], []]);
        await score(page, 'Play again', 1_000).then(() => lose(page, '1,140', refused));
        expect(runs(app), 'better run without the name').toEqual([[[1_140, undefined]], []]);
        await button(page, 'Leaderboard').click().then(() => answerSignIn(page));
        const tab = await signInTab(page);
        await expect(field(page), 'name field instead of the sign-in').toBeHidden();

        // WHEN somebody has signed in there and turns back, THEN the name stands in the field and is saved only with Enter
        it.user = person(next);
        await tab.close().then(() => comeBack(page, { name: next, signedIn: true }));
        await expect(field(page), 'name field after the sign-in').toBeFocused();
        await expect(field(page), 'refused name, to be confirmed').toHaveValue('Kim');
        expect(runs(app), 'nothing saved by itself').toEqual([[[1_140, undefined]], []]);
        await answer(page);
        await expect(field(page), 'name field after the answer').toBeHidden();
        await button(page, 'Leaderboard').click().then(() => board(page, rows));
        expect(runs(app), 'saved runs after the answer').toEqual(saved);
        await expect(page.locator('#own'), 'button after the sign-in').toHaveText('Use my own name');
    });
}

test('a copy with a sign-in of its own: who has a name there already is not asked again, and a run saved without it gets it', async ({ app }) => {
    // GIVEN Alice has a run under her own name, and her sign-in to the page has ended
    const page = await open(app, { width: 375, visitor: 'alice' }), it = await ownSignIn(app, page);
    app.expectError(/status of 403/);
    it.user = person('alice');
    await ready(page, 'Be the first keeper').then(() => become(page, { name: 'alice', signedIn: true })).then(() => page.reload()).then(() => ready(page, 'Be the first keeper'));
    await field(page).fill('Alice').then(() => field(page).dispatchEvent('keydown', { key: 'Enter', isComposing: true }));
    await expect(field(page), 'name field after the Enter that ends a word of an input method').toBeVisible();
    await page.keyboard.press('Enter');
    await button(page, 'Back').click().then(() => start(page, 'Quick game')).then(() => lose(page, '140'));
    it.user = null;
    await score(page, 'Play again', 1_000).then(() => lose(page, '1,140', 'Your name was not saved. Sign in to this page with your BrewPage account. The next game tries again.'));
    expect(runs(app), 'runs before the sign-in').toEqual([[[1_140, undefined]], [[140, 'Alice']]]);

    // WHEN she signs in there again
    await button(page, 'Leaderboard').click().then(() => answerSignIn(page));
    const tab = await signInTab(page);
    it.user = person('alice');
    await tab.close().then(() => comeBack(page, { name: 'alice', signedIn: true }));

    // THEN her better run stands under her name, and no question opens
    await expect.poll(() => runs(app), 'runs after the sign-in').toEqual([[], [[1_140, 'Alice']]]);
    await expect(page.locator('#name'), 'name in the menu').toHaveText('Alice');
    await expect(field(page), 'name field').toBeHidden();
});

test('a copy with a sign-in of its own: New name, pressed by Kim, takes no name from Bob who signs in there', async ({ app }) => {
    // GIVEN Bob has a name, and Kim, signed in to BrewPage but not on this page, presses New name before her first run
    const page = await open(app, { width: 375, visitor: 'kim' }), it = await ownSignIn(app, page);
    await give(page, 'bob', { best: 5_000, name: 'Bob Stone' });
    await become(page, { name: 'kim', signedIn: true }).then(() => page.reload()).then(() => ready(page, '1 best run'));
    await noName(page).then(() => button(page, 'Leaderboard').click()).then(() => button(page, 'New name').click());

    // WHEN Bob signs in there
    it.user = person('bob');
    await comeBack(page, { name: 'bob', signedIn: true });

    // THEN his run keeps his name
    await expect(page.locator('#name, #best'), 'best run and name in the menu').toHaveText(['Your best: quick game 5,000', 'Bob Stone']);
    await page.evaluate(() => queue);
    expect(runs(app), 'saved runs').toEqual([[], [[5_000, 'Bob Stone']]]);
});

// `was`: Kim is signed in to the page itself already, not only to BrewPage. `left`: what stands in the field afterwards, null = it is closed.
for (const [what, was, now, left, name] of [
    ['Kim is confirmed by the page: she can go on typing', null, 'kim', 'Kimber', 'Lucky Otter'],
    ['Bob, who has a name, signs in to the page: nobody asks him', null, 'bob', null, 'Bob Stone'],
    ['Bob, who has a name, takes the place of Kim: nobody asks him', 'kim', 'bob', null, 'Bob Stone'],
    ['Carl, who has no name, takes the place of Kim: he is asked with an empty field', 'kim', 'carl', '', 'Lucky Otter'],
    ['Kim signs out: the field closes', 'kim', null, null, 'Lucky Otter'],
]) {
    test(`a copy with a sign-in of its own, a name is being typed. ${what}`, async ({ app }) => {
        // GIVEN Bob has a name and a run from another device, and Kim is typing her name
        const page = await open(app, { width: 375, visitor: 'kim' }), it = await ownSignIn(app, page);
        await give(page, 'bob', { best: 5_000, name: 'Bob Stone' });
        it.user = was && person(was);
        await become(page, { name: 'kim', signedIn: true }).then(() => page.reload()).then(() => ready(page, '1 best run'));
        await expect(field(page), 'question for a name after a sign-in').toBeFocused();
        await field(page).fill('Kimber');

        // WHEN the page learns who is there now
        it.user = now && person(now);
        await comeBack(page, { name: now ?? 'guest', signedIn: !!now });
        await expect.poll(() => page.evaluate(() => hasRead && [s.user?.id, s.identity]), 'who the page knows').toEqual(now ? [`u_${now}`, 'account'] : [undefined, 'anonymous']);

        // THEN the field belongs to that person, and nothing is saved by itself
        const typed = () => page.evaluate(() => ({ left: $('typed').hidden ? null : $('mine').value, focus: document.activeElement.id === 'mine', name: $('name').textContent }));
        await expect.poll(typed, 'name field and name in the menu').toEqual({ left, focus: left !== null, name });
        await page.evaluate(() => queue);
        expect(runs(app), 'saved runs').toEqual([[], [[5_000, 'Bob Stone']]]);
    });
}

test('Bob signs in in another tab, where Alice has signed out: the tab she left shows his name and run, not what she was typing', async ({ app }) => {
    // GIVEN Bob has a name and a run from another device, and Alice is typing her name
    const page = await open(app, { width: 375, visitor: 'alice' });
    await give(page, 'bob', { best: 5_000, name: 'Bob Stone' });
    await comeBack(page, { name: 'alice', signedIn: true });
    await expect(field(page), 'question for a name after a sign-in').toBeFocused();
    await field(page).fill('Alic');

    // WHEN she signs out in another tab, THEN the field closes in the one she left
    const second = await page.context().newPage(), knows = (identity) => expect.poll(() => second.evaluate(() => hasRead && s.identity), 'who the other tab knows').toBe(identity);
    await become(page, { name: 'guest', signedIn: false }).then(() => second.goto(page.url())).then(() => knows('anonymous'));
    await expect(field(page), 'name field in the tab Alice left').toBeHidden();

    // WHEN Bob signs in there, THEN both tabs know him
    await comeBack(second, { name: 'bob', signedIn: true }).then(() => knows('account'));
    await expect(page.locator('#name, #best'), 'best run and name in the tab Alice left').toHaveText(['Your best: quick game 5,000', 'Bob Stone']);
    await expect(field(page), 'name field after his sign-in').toBeHidden();
    expect(runs(app), 'saved runs').toEqual([[], [[5_000, 'Bob Stone']]]);
});

for (const [where, own] of [['in another tab, where Alice has signed out', false], ['to the page itself', true]]) {
    test(`Bob signs in ${where}: his run in the tab Alice left does not carry her name`, async ({ app }) => {
        // GIVEN Alice has a run under her own name, and her tab stays open
        const page = await open(app, { width: 375, visitor: 'alice' }), it = own ? await ownSignIn(app, page) : {};
        it.user = person('alice');
        await ready(page, 'Be the first keeper').then(() => become(page, { name: 'alice', signedIn: true })).then(() => page.reload()).then(() => ready(page, 'Be the first keeper'));
        await field(page).fill('Alice').then(() => page.keyboard.press('Enter'));
        await button(page, 'Back').click().then(() => start(page, 'Quick game')).then(() => lose(page, '140'));

        // WHEN Bob signs in and plays there
        const second = await page.context().newPage(), knows = (identity) => expect.poll(() => second.evaluate(() => hasRead && s.identity), 'who the other tab knows').toBe(identity);
        await become(page, { name: 'guest', signedIn: own }).then(() => second.goto(page.url())).then(() => knows(own ? 'account' : 'anonymous'));
        await become(page, { name: 'bob', signedIn: true });
        it.user = person('bob');
        await page.evaluate(() => dispatchEvent(new Event('focus')));
        await expect(page.locator('#name'), 'name in the tab Alice left').toHaveText('Lucky Otter');
        await score(page, 'Play again', 1_000).then(() => lose(page, '1,140'));

        // THEN his run has no name and hers keeps it
        expect(runs(app), 'saved runs').toEqual([[[1_140, undefined]], [[140, 'Alice']]]);
    });
}

for (const [place, enter, leave] of [
    ['Help is open', (page) => button(page, 'Help').click(), (page) => button(page, 'Back').click()],
    ...[['a quick game', 'Quick game'], ['a voyage', 'Play']].map(([kind, press]) => [`${kind} is paused`,
        (page) => start(page, press).then(() => button(page, 'Pause').tap()).then(() => rest(page)),
        (page) => button(page, 'Menu').tap().then(() => rest(page)).then(() => button(page, 'End this game?').tap())]),
]) {
    test(`the question for a name waits while ${place}`, async ({ app }) => {
        // GIVEN a guest, WHEN she signs in meanwhile, THEN nothing opens
        const page = await open(app, { width: 375, visitor: 'eve' });
        await ready(page, 'Be the first keeper').then(() => enter(page));
        const view = await stage(page).getAttribute('data-view');
        await comeBack(page, { name: 'eve', signedIn: true });
        await expect.poll(() => page.evaluate(() => hasRead && s.identity), 'the page knows who plays').toBe('account');
        await expect(field(page), 'name field meanwhile').toBeHidden();
        await expect(stage(page), 'what she was looking at').toHaveAttribute('data-view', view);

        // WHEN she leaves it, THEN she is asked
        await leave(page);
        await expect(field(page), 'name field afterwards').toBeFocused();
    });
}

test('a game that cannot be loaded says so, and so does a page that cannot save', async ({ app }) => {
    // GIVEN the 3D engine does not arrive: its server is silent for 20 seconds, the next time there is no connection
    const page = await open(app, { width: 375 }), engine = '**/vendor/three/**', best = page.locator('#best');
    app.expectError(/No answer/);
    app.expectError(/ERR_FAILED/);
    app.expectError(/dynamically imported module/);
    for (const [answer, seconds] of [[() => {}, 20], [(route) => route.abort(), 0]]) {
        await page.route(engine, answer);
        await button(page, 'Quick game').click().then(() => page.clock.fastForward(seconds * 1_000));
        await expect(page.getByRole('alert'), `reason after ${seconds} seconds`).toHaveText('The game cannot run right now. It needs a browser with WebGL 2 and a connection.');
        await rest(page).then(() => button(page, 'Try again').click());
        await ready(page, 'Be the first keeper');
    }
    await page.unroute(engine);

    // WHEN a copy cannot save at all, THEN it can be played, says so and still knows the best run after a reload
    await app.withoutPageData(page);
    await ready(page, NEVER);
    await expect(page.locator('#privacy'), 'line about saving').toBeHidden();
    await start(page, 'Quick game').then(() => lose(page, '140', NEVER));
    await page.reload();
    await ready(page, NEVER);
    await expect(best, 'best run of a copy after a reload').toHaveText('Your best: quick game 140');

    // WHEN saving fails for a moment, THEN the page asks once more: a second failure is told, else the run that waited is saved
    await page.clock.resume();
    await page.unroute('**/_bp/state/v1');
    app.expectError(/status of 503/);
    for (let [failures, line] of [[2, LATER], [1, '1 best run']]) {
        await page.route('**/_bp/state/v1', (route) => (failures-- > 0 ? route.fulfill({ status: 503 }) : route.fallback()));
        await page.reload();
        await ready(page, line);
    }

    // GIVEN Cleo, signed in, begins a voyage over a broken saved one, loses a flame and pauses while nothing can be saved
    await page.clock.pauseAt(600_000);
    await become(page, { name: 'cleo', signedIn: true }).then(() => page.evaluate(() => localStorage.setItem('lantern-voyage', '{broken'))).then(() => page.reload());
    await ready(page, '1 best run').then(() => noName(page));
    await page.route('**/voyage/me', (route) => (route.request().method() === 'GET' ? route.fallback() : route.fulfill({ status: 503 })));
    await start(page, 'Play').then(() => pass(page, 15));
    await expect(page.locator('#flames'), 'flames').toHaveAccessibleName('Flames: 2 of 3');
    await button(page, 'Pause').tap();
    await expect(best, 'best runs of Cleo').toHaveText('Your best: voyage 315');
    await status(page, 'Your best run was not saved. Saving is not available on this page right now. The next game tries again.');

    // WHEN she signs out and the next guest plays before saving is back, THEN the reload the page asks for saves the guest's run;
    // her voyage is neither shown to the guest nor saved for the guest
    await page.route('**/_bp/state/v1', (route) => route.fulfill({ status: 503 }));
    await become(page, { name: 'dan', signedIn: false }).then(() => page.clock.resume()).then(() => page.reload());
    await ready(page, LATER);
    await expect(best, 'best runs shown to the next guest').toHaveText('');
    await page.clock.pauseAt(1_200_000).then(() => start(page, 'Quick game')).then(() => page.clock.resume()).then(() => lose(page, '140', LATER));
    await page.unroute('**/_bp/state/v1').then(() => page.unroute('**/voyage/me')).then(() => page.reload());
    await ready(page, '2 best runs');
    await expect(best, 'best runs of the guest').toHaveText('Your best: quick game 140');
    expect(values(app, 'voyage'), 'stored voyages').toEqual([]);
});

// By day a finger or the mouse picks a place: each is told its own way. `leave`: with Pause, or with Tab to the links below the game. `fire`: Flare.
const byDay = [
    { device: 'on a phone', width: 375, last: 'Full screen', line: 'Tap the sea to pick where to build', press: (page, x, y) => page.touchscreen.tap(x, y), leave: (_, game) => button(game, 'Pause').tap(),
        fire: (_, game) => button(game, 'Flare').tap() },
    { device: 'on a computer', width: 1280, last: 'Start a new voyage', line: 'Click the sea to pick where to build', press: (page, x, y) => page.mouse.click(x, y), fire: (page) => page.keyboard.press('Space'),
        leave: async (page) => { for (const key of ['Tab', 'Tab', 'Tab']) await page.keyboard.press(key); } },
];
for (const { device, width: wide, last, line, press, leave, fire } of byDay) {
    test(`${device}, in a frame: the first day of a voyage, then a quick game up to the gift of the first sea boss`, async ({ app }) => {
        const page = await open(app, { width: wide, framed: true }), game = page.frameLocator('iframe'), gifts = game.locator('.card');
        await ready(game, 'Be the first keeper');
        if (wide === 375) await app.shot('375-light-framed');
        expect((await button(game, 'Play').boundingBox()).height, 'both start buttons are of one height').toBe((await button(game, 'Quick game').boundingBox()).height);

        // WHEN the first shop opens, without full screen as on an iPhone, with a fourth card as on later days, and the game is paused while the phone is turned,
        // THEN each card says in letters one can read what it does, coins and the way on are in sight, no place to build on lies under the shop,
        // no key covers a price, a press near the lower edge of a card buys that card, and at night no lamp lies over the rock of a phone on its side
        const deal = () => stage(game).evaluate(() => {
            $('say-tap').said = $('say-click').said = false;
            Object.assign(g, { coins: 999, shop: [...g.shop.slice(0, 3).map((card) => ({ ...card, sold: false })), { key: 'mend', price: 40, sold: false }] });
            hud();
            return g.shop.map(({ key }) => wordOf(key));
        });
        await stage(game).evaluate(() => Object.defineProperty(document, 'fullscreenEnabled', { value: false })).then(() => start(game, 'Play')).then(() => keep(game, 1)).then(() => rest(game));
        const [name] = await deal(), lamps = [], lying = { width: 844, height: 390, frame: 307 };
        const turn = ({ frame = 640, ...size }) => page.setViewportSize(size).then(() => page.locator('iframe').evaluate((el, height) => { el.style.height = `${height}px`; }, frame));
        for (const size of [lying, { width: 667, height: 375 }, { width: 430, height: 812 }, page.viewportSize()]) {
            await button(game, 'Pause').click().then(() => turn(size));
            await start(game, 'Continue');
            const letters = await gifts.locator('small').evaluateAll((all) => all.map((el) => Math.min(el.offsetHeight, parseFloat(getComputedStyle(el).fontSize)) >= 11));
            expect(letters, `what the four cards do, at least 11 px high on ${size.width} px`).toEqual([true, true, true, true]);
            await expect(game.locator('#purse'), `coins above the cards on ${size.width} px`).toBeInViewport({ ratio: 1 });
            await expect(button(game, 'Start the night'), `the button below the cards on ${size.width} px`).toBeInViewport({ ratio: 1 });
            expect(await covered(game), `places to build on under the shop on ${size.width} px`).toBe(0);
            expect(await underKeys(gifts), `prices under a key on ${size.width} px`).toBe(0);
            const card = await gifts.first().boundingBox();
            await press(page, card.x + card.width / 2, card.y + card.height - 3).then(() => pass(game, 0));
            await expect(game.locator('.sold b'), `bought by a press near the lower edge of the first card on ${size.width} px`).toHaveText([name]);
            lamps.push(await onRock(game));
            await deal();
        }
        expect(lamps.slice(0, 2), 'lamps over the rock for the left and the right thumb, on 844 and on 667 px').toEqual([[0, 0], [0, 0]]);

        // WHEN the player does what the line above the cards says, THEN the light turns there
        await expect(game.locator('#tonight'), 'line above the cards').toHaveText(line);
        const { x, y, width, height } = await stage(game).boundingBox();
        await press(page, x + width * 0.7, y + height * 0.4).then(() => pass(game, 0.1));
        expect(await stage(game).evaluate(() => Math.sign(g.aim)), 'side the light points to').toBe(1);

        // WHEN the player comes back later, THEN all of the start menu is in sight, on a phone on its side too
        await page.reload();
        for (const size of [lying, page.viewportSize()]) {
            await turn(size);
            await expect(button(game, 'Continue voyage'), `the voyage left behind on ${size.width} px`).toBeInViewport({ ratio: 1 });
            await expect(button(game, last), `end of the menu on ${size.width} px`).toBeInViewport({ ratio: 1 });
        }

        // WHEN the player turns to something else, THEN the game waits; WHEN the first boss is beaten, THEN one of two gifts goes along
        await start(game, 'Quick game').then(() => leave(page, game)).then(() => start(game, 'Continue'));
        expect(await keep(game, 4).finally(() => rest(game)), 'levels held').toBe(4);
        await expect(gifts.locator('b'), 'gifts').toHaveText(['Build higher', 'Hotter light']);
        await gifts.first().click().then(() => pass(game, 8));
        await expect(game.locator('#night'), 'level after the boss').toHaveText('Day 5');
        await expect(game.locator('#flames'), 'flames').toHaveAccessibleName('Flames: 4 of 4');

        // WHEN a flame is lost and the full Flare is fired, THEN it burns the fog on the whole sea, and a chain of 20, not of 19, brings the flame back
        await pass(game, 11);
        for (const [wisps, lit] of [[19, 3], [20, 4]]) {
            await stage(game).evaluate((_, count) => {
                Object.assign(g, { fog: [], chain: 0, charge: 1, wait: 2 });
                for (let i = 0; i < count; i += 1) addFog(g, 0, (i % 5 / 2 - 1) * g.span, 19 + i);
                hud();
            }, wisps);
            await fire(page, game).then(() => pass(game, 1.4));
            await expect(game.locator('#streak'), `fog burnt by Flare, ${wisps} on the sea`).toHaveText(`Chain ${wisps}`);
            await expect(game.locator('#flames'), `flames after a chain of ${wisps}`).toHaveAccessibleName(`Flames: ${lit} of 4`);
        }
        await pass(game, 120).then(() => status(game, 'Best run saved.'));
        await expect(game.locator('#players'), 'a voyage and a quick game of one player').toHaveText('2 best runs');
        expect(values(app, 'board').map(({ night }) => night), 'stored runs').toEqual([5]);
    });
}
