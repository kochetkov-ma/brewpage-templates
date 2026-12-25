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
    const sign = async (signedIn) => {
        await ben.evaluate((visitor) => fetch('/_bp/dev/api/as', { method: 'POST', body: JSON.stringify({ visitor }) }), { name: 'ben', signedIn });
        await ben.reload();
        await ready(ben, '1 best run');
    };
    await sign(true);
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
    await ben.unroute('**/board/me').then(() => sign(true));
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
    await status(ben, 'Best run saved.');
    await board(ben, ['1 Ben of the Rock Night 1 370', '2 Clever Lobster Night 1 240']);

    // WHEN the author opens the page, THEN both runs are listed, the newest first
    const author = await app.owner({ ...phone, now: Date.now() }), rows = author.locator('#owner-list li');
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(rows, 'all runs').toHaveText([/^Ben of the Rock \(\w{6}\), quick game 370, Night 1Remove$/, /^Clever Lobster \(\w{6}\), quick game 240, Night 1Remove$/]);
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
    const become = (name, signedIn) => page.evaluate((visitor) => fetch('/_bp/dev/api/as', { method: 'POST', body: JSON.stringify({ visitor }) }), { name, signedIn });
    await page.clock.pauseAt(600_000);
    await become('cleo', true).then(() => page.evaluate(() => localStorage.setItem('lantern-voyage', '{broken'))).then(() => page.reload());
    await ready(page, '1 best run');
    await page.route('**/voyage/me', (route) => (route.request().method() === 'GET' ? route.fallback() : route.fulfill({ status: 503 })));
    await start(page, 'Play').then(() => pass(page, 15));
    await expect(page.locator('#flames'), 'flames').toHaveAccessibleName('Flames: 2 of 3');
    await button(page, 'Pause').tap();
    await expect(best, 'best runs of Cleo').toHaveText('Your best: voyage 315');
    await status(page, 'Your best run was not saved. Saving is not available on this page right now. The next game tries again.');

    // WHEN she signs out and the next guest plays before saving is back, THEN the reload the page asks for saves the guest's run;
    // her voyage is neither shown to the guest nor saved for the guest
    await page.route('**/_bp/state/v1', (route) => route.fulfill({ status: 503 }));
    await become('dan', false).then(() => page.clock.resume()).then(() => page.reload());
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
