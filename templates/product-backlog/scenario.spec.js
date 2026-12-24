import { expect, matrix, test } from '../../tests/fixtures.js';

const EXPORT = 'Export reports to CSV', SSO = 'Single sign-on for team accounts', DARK = 'Dark mode', FASTER = 'Faster dashboard loading';
const EMAILS = 'Scheduled report emails', INVITE = 'Invite teammates by link', UNDO = 'Undo for deleted reports', ONBOARDING = 'Onboarding checklist';
const START = [EXPORT, SSO, DARK, FASTER, EMAILS, INVITE, UNDO, ONBOARDING];

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, label) => page.getByRole('button', { name: label, exact: true });
const card = (page, task) => page.locator('#board > li').filter({ has: page.locator('.ttl', { hasText: task }) });
const number = (page, task) => card(page, task).locator('.row .rank b');
const handle = (page, task) => page.getByRole('button', { name: `Move ${task}, place` });
const board = (page, tasks) => expect(page.locator('#board .ttl'), 'board, top first').toHaveText(tasks);
const notice = (page, text) => expect(page.locator('#status'), 'notice').toHaveText(text);
const saved = (page, task, place) => notice(page, `Saved: “${task}” is now #${place}.`);
const toTop = async (page, task) => { await handle(page, task).press('Alt+Home'); await saved(page, task, 1); };
const recent = (page, moves) => expect(page.locator('#recent li'), 'recent moves').toHaveText(moves);
// One entry per person: their latest move and the board after it, as task ids.
const stored = (app) => app.entries('moves').map(({ value }) => `${value.t} #${value.from} to #${value.to}: ${value.order.join(' ')}`);
// Every handle stays disabled until moves can be saved, so "enabled" means the page is ready.
const ready = (page) => expect(handle(page, EXPORT), 'page is ready').toBeEnabled();

// Drags a task by its handle until its middle is just past the middle of another one.
// After a repaint cards glide to their places; pages opened with reduced motion have them there at once.
async function drag(page, pointer, task, target) {
    const [grip, from, to] = await Promise.all([handle(page, task), card(page, task), card(page, target)].map((part) => part.boundingBox()));
    const way = to.y + to.height / 2 - from.y - from.height / 2;
    const [x, y] = [grip.x + grip.width / 2, grip.y + grip.height / 2], place = await number(page, target).textContent();
    await pointer.down(x, y);
    await pointer.move(x, y + way + 4 * Math.sign(way));
    await expect(number(page, task), 'its number while held').toHaveText(place);
    await pointer.up();
}
const mouse = ({ mouse: m }) => ({ down: (x, y) => m.move(x, y).then(() => m.down()), move: (x, y) => m.move(x, y, { steps: 5 }), up: () => m.up() });
// Playwright's own touchscreen can only tap.
const finger = (page) => page.context().newCDPSession(page).then((browser) => {
    const touch = (type) => (x, y) => browser.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    return { down: touch('touchStart'), move: touch('touchMove'), up: touch('touchEnd') };
});

// Remove asks first: the second press counts half a second later. The page is opened with `now`.
async function removeRow(page, row) {
    for (const label of ['Remove', 'Sure?']) {
        await page.clock.runFor(500);
        await row.getByText(label, { exact: true }).click();
    }
}

const byTouch = async (page) => drag(page, await finger(page), EXPORT, FASTER);
const byKeyboard = async (page) => {
    for (const key of ['Tab', 'Space', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Space']) await page.keyboard.press(key);
};

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: a task taken by its handle stays where it was dropped`, async ({ app }) => {
        const page = await app.open({ width, theme });
        await ready(page);
        await recent(page, ['No moves yet. Drag a task to start.']);
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor moves the first task to the fourth place, THEN it stands there, also after a reload
        await page.evaluate(() => {
            window.landed = [];
            document.addEventListener('animationend', ({ target }) => target.matches('.rank .fly') && window.landed.push(target.dataset.t), true);
        });
        await act(page);
        await saved(page, EXPORT, 4);
        await expect.poll(() => page.evaluate(() => window.landed), 'marks that flew to their end over the numbers').toEqual(['changed']);
        await expect(page.locator('.fly'), 'marks left').toHaveCount(0);
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await board(page, [SSO, DARK, FASTER, EXPORT, EMAILS, INVITE, UNDO, ONBOARDING]);
        await recent(page, [`You moved “${EXPORT}” #1 → #4 just now`]);
        await expect(page.locator('.teambar'), 'line above the board').toHaveText('Shared board · 1 person moved tasks Your move is saved', { useInnerText: true });
        expect(stored(app), 'stored moves').toEqual(['t1 #1 to #4: t2 t3 t4 t1 t5 t6 t7 t8']);
    });
}

// Holds back requests of a page until the test lets them go: its saves, or its readings of the board.
async function holdBack(page, method, url) {
    const { promise, resolve } = Promise.withResolvers();
    const sent = page.waitForRequest((request) => request.method() === method);
    await page.route(url, async (route) => {
        if (route.request().method() === method) await promise;
        await route.fallback();
    });
    return { sent, letGo: resolve };
}
const holdSaves = (page) => holdBack(page, 'PUT', '**/_bp/state/v1/moves/*');
const READING = '**/_bp/state/v1/moves?*';

// Runs the clock of a page until it has asked for the totals once.
const news = (page) => Promise.all([page.waitForResponse('**/moves/_stats*'), page.clock.runFor(6000)]);

test('a move on a page that is behind keeps the move it has not seen yet', async ({ app }) => {
    // GIVEN Ben's page, which asks for news every 5 seconds; here its clock stands still
    const ben = await app.visitor('ben', { now: 0, reducedMotion: true });
    await ready(ben);
    await ben.clock.pauseAt(3_600_000);
    // WHEN Ada moves a task to the top and Ben, who still sees the old board, drops another one above the second, THEN both boards hold both
    const ada = await app.visitor('ada', { reducedMotion: true });
    await toTop(ada, EMAILS);
    await drag(ben, mouse(ben), FASTER, SSO);
    await saved(ben, FASTER, 3);
    const both = [EMAILS, EXPORT, FASTER, SSO, DARK, INVITE, UNDO, ONBOARDING];
    await board(ben, both);
    await ada.reload();
    await board(ada, both);
    await recent(ada, [new RegExp(`^Visitor [0-9A-F]{4} moved “${FASTER}” #5 → #3 just now$`), `You moved “${EMAILS}” #5 → #1 just now`]);
    // WHEN Ada moves again and Ben's page fails to read the board once, THEN the next news show him the move, without a reload
    await news(ben);
    await ready(ada);
    await drag(ada, mouse(ada), DARK, EXPORT);
    await saved(ada, DARK, 2);
    app.expectError(/status of 503/);
    const refuse = (failures = 1) => ben.route(READING, (route) => (failures-- > 0 ? route.fulfill({ status: 503, json: { status: 503, message: 'Not available.' } }) : route.fallback()));
    await refuse();
    await Promise.all([ben.waitForResponse((response) => response.status() === 503), news(ben)]);
    await news(ben);
    await notice(ben, new RegExp(`^Visitor [0-9A-F]{4} moved “${DARK}” to #2\\.$`));
    const still = [EMAILS, DARK, EXPORT, FASTER, SSO, INVITE, UNDO, ONBOARDING];
    await board(ben, still);
    // WHEN Ben holds a task while Ada moves one, THEN his board stands still; though his drop fails, the next news show her move
    await handle(ben, SSO).press('Space');
    await toTop(ada, UNDO);
    await news(ben);
    await board(ben, still);
    await refuse();
    await ben.keyboard.press('ArrowUp');
    await expect(number(ben, SSO), 'its number while held').toHaveText('4');
    await ben.keyboard.press('Space');
    await expect(card(ben, SSO).locator('.err'), 'error in the card').toHaveText('Not available.');
    await news(ben);
    const caughtUp = [UNDO, EMAILS, DARK, EXPORT, FASTER, SSO, INVITE, ONBOARDING];
    await board(ben, caughtUp);
    // WHEN he takes the next task while his last move still reads the board, where Ada was faster, THEN her move waits for his hand too
    const reading = await holdBack(ben, 'GET', READING);
    await toTop(ada, INVITE);
    await handle(ben, INVITE).press('Alt+Home');
    await handle(ben, EXPORT).press('Space');
    reading.letGo();
    await notice(ben, `“${INVITE}” is already #1.`);
    await board(ben, caughtUp);
    await ben.keyboard.press('Escape');
    await board(ben, [INVITE, UNDO, EMAILS, DARK, EXPORT, FASTER, SSO, ONBOARDING]);
});

test('two people move tasks at the same moment, every move stays; the author takes them back, then resets the board', async ({ app }) => {
    // WHEN Ben's move is on its way while Ada saves two, THEN all three stand on top for both, for Ben without a reload
    const ada = await app.visitor('ada'), ben = await app.visitor('ben', { now: 0 });
    await Promise.all([ada, ben].map(ready));
    const save = await holdSaves(ben);
    await handle(ben, UNDO).press('Alt+Home');
    await save.sent;
    for (const task of [ONBOARDING, DARK]) await toTop(ada, task);
    await expect(handle(ada, DARK), 'the moved handle').toBeFocused();
    await news(ben);
    save.letGo();
    await saved(ben, UNDO, 1);
    const all = [UNDO, DARK, ONBOARDING, EXPORT, SSO, FASTER, EMAILS, INVITE];
    await board(ben, all);
    await ada.reload();
    await board(ada, all);
    // WHEN the author opens the page, THEN every person is listed, the latest move first
    const author = await app.owner({ width: 375, theme: 'light', now: Date.now() });
    const rows = author.locator('#owner-list li'), top = rows.first().getByRole('button'), answer = author.locator('#owner-status');
    const listed = (moves) => expect(rows.locator('small:nth-of-type(1)'), 'all moves').toHaveText(moves, { useInnerText: true });
    const adas = `Moved “${DARK}” #4 → #1, just now`, bens = `Moved “${SSO}” #4 → #1, just now`, shown = ' (the board shows this order)';
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(ada.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await listed([`Moved “${UNDO}” #7 → #1, just now${shown}`, adas]);
    await expect(rows.first().locator('small').last(), 'board of the latest move').toHaveText(/^Board after it: 1 Undo for deleted reports · 2 Dark mode · 3 Onboarding checklist · 4 Export/);
    await app.shot('375-light-author');
    // WHEN the author presses the top Remove twice, quickly, THEN it only asks, and the question goes away again
    await top.dblclick();
    await expect(top, 'question').toHaveText('Sure?');
    await author.clock.runFor(4000);
    await expect(top, 'button after 4 seconds').toHaveText('Remove');
    expect(stored(app).length, 'people with moves').toBe(2);
    // WHEN the second press comes half a second later, THEN exactly Ben's moves go, Ada's stay, and Ben's page no longer claims his
    await removeRow(author, rows.first());
    await expect(answer, 'answer to Remove').toHaveText('Removed: the board is back to the order in the top row.');
    await listed([adas + shown]);
    await expect(top, "Ada's Remove").toBeFocused();
    await board(author, [DARK, ONBOARDING, EXPORT, SSO, FASTER, EMAILS, INVITE, UNDO]);
    await news(ben);
    await expect(ben.locator('#mine-state'), 'own move').toHaveText("You haven't moved a task yet");
    // WHEN Ben moves again, THEN his row joins by itself and the focus goes down with Ada's; WHEN hers goes, THEN the board stays
    await toTop(ben, SSO);
    await news(author);
    await listed([bens + shown, adas]);
    await expect(rows.last().getByRole('button'), "Ada's Remove").toBeFocused();
    await removeRow(author, rows.last());
    await expect(answer, 'answer to Remove').toHaveText('Removed.');
    await board(author, [SSO, DARK, ONBOARDING, EXPORT, FASTER, EMAILS, INVITE, UNDO]);
    await toTop(author, INVITE);
    await news(author);
    await listed([`Moved “${INVITE}” #7 → #1, just now${shown}`, bens]);
    // WHEN the author presses Enter twice on Reset, THEN the moves stay; only a yes to the question brings the board back to its start
    const reset = button(author, 'Reset to the starting order');
    for (const target of [reset, author.locator(':focus')]) await target.press('Enter');
    await expect(button(author, 'Yes, reset'), 'question').toBeHidden();
    expect(stored(app).length, 'people with moves').toBe(2);
    await reset.click();
    await button(author, 'Yes, reset').click();
    await expect(answer, 'answer to Reset').toHaveText('Every move is removed.');
    await board(author, START);
    expect(stored(app), 'stored moves').toEqual([]);
});

test('Down stays under the finger, a task can be taken while the last move is being saved', async ({ app }) => {
    // GIVEN a card on a phone, opened by a tap on its handle
    const page = await app.open({ width: 375, reducedMotion: true });
    await handle(page, FASTER).tap();
    const down = card(page, FASTER).getByRole('button', { name: 'Down' });
    const box = await down.scrollIntoViewIfNeeded().then(() => down.boundingBox());
    // WHEN Down is pressed three times on the same spot, THEN the task goes down three places
    for (const place of [5, 6, 7]) {
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
        await saved(page, FASTER, place);
    }
    await card(page, FASTER).locator('.open').tap();
    // WHEN one task is dropped and the next one is moved before the first is saved, a third one in another tab, THEN all moves count
    const other = await page.context().newPage(), save = await holdSaves(page);
    await other.goto(page.url());
    await ready(other);
    await page.evaluate(() => scrollTo(0, 0));
    await drag(page, mouse(page), EXPORT, SSO);
    await save.sent;
    await drag(page, mouse(page), DARK, EXPORT);
    await handle(other, ONBOARDING).press('Alt+Home');
    // Both tabs read once more: a save that did not wait for the first has read the old board by now.
    for (const tab of [page, other]) await tab.evaluate(() => bp.state().then((state) => state.col('moves').list()));
    save.letGo();
    await saved(page, DARK, 3);
    await saved(other, ONBOARDING, 1);
    await page.reload();
    await board(page, [ONBOARDING, SSO, DARK, EXPORT, EMAILS, INVITE, UNDO, FASTER]);
    // WHEN the visitor signs in to BrewPage, THEN that opens a tab of its own
    await Promise.all([page.waitForEvent('popup'), page.evaluate(() => bp.state().then((state) => state.signIn()).catch(() => {}))]);
});

test('without a connection the task goes back and the page says why; a copy that cannot save lets you arrange the board for yourself', async ({ app }) => {
    const page = await app.open({ width: 375, reducedMotion: true });
    await ready(page);
    await page.context().setOffline(true);
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await drag(page, mouse(page), SSO, FASTER);
    await expect(card(page, SSO).locator('.err'), 'error in the card').toHaveText("Couldn't reach BrewPage. Check your connection and try again.");
    await board(page, START);
    await app.shot('375-light-error');
    await page.context().setOffline(false);
    await drag(page, mouse(page), SSO, FASTER);
    await saved(page, SSO, 4);
    await board(page, [EXPORT, DARK, FASTER, SSO, EMAILS, INVITE, UNDO, ONBOARDING]);
    // WHEN sharing fails once, THEN the page works; twice, or on a copy that never shares, THEN the note says why and the board still moves
    const start = (failures) => page.route('**/_bp/state/v1', (route) => (failures-- > 0 ? route.fulfill({ status: 503 }) : route.fallback())).then(() => page.reload());
    const note = (text) => expect(page.locator('#note'), 'note').toHaveText(`${text} You can still arrange the tasks for yourself until you reload.`);
    app.expectError(/status of 503/);
    await start(1);
    await recent(page, [`You moved “${SSO}” #2 → #4 just now`]);
    await start(2);
    await note('Sharing moves is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await note('This copy does not share moves.');
    await expect(page.locator('.lead'), 'invitation').toHaveText('Drag a task by its handle to where it belongs.', { useInnerText: true });
    await handle(page, SSO).press('Alt+ArrowUp');
    await notice(page, "Moved here only: moves can't be shared on this page.");
    // WHEN the next task is picked up and left in the air, THEN it goes back and the page says so
    for (const key of ['Space', 'ArrowDown', 'Tab', 'Tab']) await page.keyboard.press(key);
    await notice(page, 'Move cancelled.');
    await board(page, [SSO, EXPORT, DARK, FASTER, EMAILS, INVITE, UNDO, ONBOARDING]);
    expect(stored(app), 'stored moves').toEqual(['t2 #2 to #4: t1 t3 t4 t2 t5 t6 t7 t8']);
});

test('works inside a frame on another page, a card leads to a related one', async ({ app }) => {
    const backlog = (await app.open({ width: 375, framed: true })).frameLocator('iframe');
    await ready(backlog);
    await app.shot('375-light-framed');
    await card(backlog, EXPORT).locator('.open').click();
    await expect(card(backlog, EXPORT).locator('.meta'), 'opened card').toHaveText('Assignee A Ana Importance High Complexity 3 points', { useInnerText: true });
    await expect(card(backlog, EXPORT).locator('.rel li'), 'related tasks').toHaveText([`#5${EMAILS}`, `#7${UNDO}`]);
    await card(backlog, EXPORT).getByRole('button', { name: UNDO }).click();
    await expect(card(backlog, UNDO).locator('.desc'), 'related card').toBeInViewport();
    await card(backlog, UNDO).getByRole('button', { name: 'Move to top' }).click();
    await saved(backlog, UNDO, 1);
    expect(stored(app), 'stored moves').toEqual(['t7 #7 to #1: t7 t1 t2 t3 t4 t5 t6 t8']);
});
