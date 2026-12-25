import { expect, matrix, test } from '../../tests/fixtures.js';

const EXPORT = 'Export reports to CSV', SSO = 'Single sign-on for team accounts', DARK = 'Dark mode', FASTER = 'Faster dashboard loading';
const EMAILS = 'Scheduled report emails', INVITE = 'Invite teammates by link', UNDO = 'Undo for deleted reports', ONBOARDING = 'Onboarding checklist';
const START = [EXPORT, SSO, DARK, FASTER, EMAILS, INVITE, UNDO, ONBOARDING];
const PHONE = { width: 375, reducedMotion: true };

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, label) => page.getByRole('button', { name: label, exact: true });
const card = (page, task) => page.locator('#board > li').filter({ has: page.locator('.ttl', { hasText: task }) });
const number = (page, task) => card(page, task).locator('.row .rank b');
const handle = (page, task) => page.getByRole('button', { name: `Move ${task}, place` });
const board = (page, tasks) => expect(page.locator('#board .ttl'), 'board, top first').toHaveText(tasks);
const notice = (page, text) => expect(page.locator('#status'), 'notice').toHaveText(text);
const saved = (page, task, place) => notice(page, `Saved: “${task}” is now #${place}.`);
const recent = (page, moves) => expect(page.locator('#recent li'), 'recent moves').toHaveText(moves);
// One entry per person: their latest move and the board after it, as task ids.
const stored = (app) => app.entries('moves').map(({ value }) => `${value.t} #${value.from} to #${value.to}: ${value.order.join(' ')}`);
// Every handle stays disabled until moves can be saved, so "enabled" means the page is ready.
const ready = (page) => expect(handle(page, EXPORT), 'page is ready').toBeEnabled();

async function toTop(page, task) {
    await handle(page, task).press('Alt+Home');
    await saved(page, task, 1);
}

// The page asks for news every 5 seconds: moves its clock on to the next reading and waits for all of it, only then the page plans the one after.
const news = (page) => Promise.all([page.waitForResponse('**/moves/_stats*'), page.clock.runFor(6_000)]).then(([answer]) => answer.finished());

// Drags a task by its handle until its middle is just past the middle of another one.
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
        await act(page);
        await saved(page, EXPORT, 4);
        await expect(page.locator('.fly'), 'marks over the numbers').toHaveCount(0);
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await board(page, [SSO, DARK, FASTER, EXPORT, EMAILS, INVITE, UNDO, ONBOARDING]);
        await recent(page, [`You moved “${EXPORT}” #1 → #4 just now`]);
        const line = 'Shared board · 1 person moved tasks Your move is saved';
        await expect(page.locator('.teambar'), 'line above the board').toHaveText(line, { useInnerText: true });
        expect(stored(app), 'stored moves').toEqual(['t1 #1 to #4: t2 t3 t4 t1 t5 t6 t7 t8']);
    });
}

test('a move on a board that is behind, or made with a task in the hand, keeps the moves of the others', async ({ app }) => {
    // GIVEN Ben's page, whose clock stands still so that it never hears of news, and a move of Ada
    const ben = await app.visitor('ben', { now: 0, reducedMotion: true }), ada = await app.visitor('ada');
    await ready(ben);
    await ben.clock.pauseAt(3_600_000);
    await toTop(ada, EMAILS);

    // WHEN Ben, who still sees the old board, drops a task above the second one, THEN both boards hold both moves
    await drag(ben, mouse(ben), FASTER, SSO);
    await saved(ben, FASTER, 3);
    const both = [EMAILS, EXPORT, FASTER, SSO, DARK, INVITE, UNDO, ONBOARDING];
    await board(ben, both);
    await ada.reload();
    await board(ada, both);
    await recent(ada, [new RegExp(`^Visitor [0-9A-F]{4} moved “${FASTER}” #5 → #3 just now$`), `You moved “${EMAILS}” #5 → #1 just now`]);

    // WHEN he holds a task while Ada moves one, THEN his board stands still until he drops it, then it holds both again
    await handle(ben, SSO).press('Space');
    await toTop(ada, UNDO);
    for (const key of ['ArrowUp', 'ArrowDown', 'ArrowUp']) {
        await news(ben);
        await ben.keyboard.press(key);
    }
    await board(ben, [EMAILS, EXPORT, SSO, FASTER, DARK, INVITE, UNDO, ONBOARDING]);
    await ben.keyboard.press('Space');
    await saved(ben, SSO, 4);
    const three = [UNDO, EMAILS, EXPORT, SSO, FASTER, DARK, INVITE, ONBOARDING], failure = 'Saving is not available on this page right now.';
    await board(ben, three);

    // WHEN his next move is refused, THEN nothing beside the error calls it saved
    await app.refuse(ben, '**/moves/me', { method: 'PUT' });
    await handle(ben, INVITE).press('Alt+Home');
    await expect(card(ben, INVITE).locator('.err'), 'error in the card').toHaveText(failure);
    await expect(ben.getByText('Your move is saved'), 'own move').toBeHidden();

    // WHEN his page opens but cannot read the board, THEN the next reading brings the board and takes the error away
    await app.refuse(ben, '**/moves?*');
    await ben.reload();
    await expect(ben.locator('#board + .err'), 'error below the board').toHaveText(failure);
    await news(ben);
    await board(ben, three);
    await expect(ben.locator('.err'), 'error').toBeHidden();

    // WHEN Ada's entry holds values no page writes, THEN Ben's board keeps every task once and tells only true moves
    const junk = { t: '__proto__', from: 0, to: 99, order: ['<b>t8</b>', '__proto__', 8, 't5', 't5'] };
    for (const [value, tasks] of [[junk, [EMAILS, EXPORT, SSO, DARK, FASTER, INVITE, UNDO, ONBOARDING]], [{ ...junk, order: { 0: 't8' }, tick: '0' }, START]]) {
        await ada.evaluate(async (entry) => (await bp.state()).col('moves').set('me', entry), value);
        await news(ben);
        await board(ben, tasks);
        await recent(ben, [`You moved “${SSO}” #5 → #4 just now`]);
    }
});

test('two people move tasks at the same moment, every move stays; the author takes one back, then resets the board', async ({ app }) => {
    // WHEN Ben's move is on its way while Ada saves two, THEN all three stand on top for both, for Ben without a reload
    const ada = await app.visitor('ada'), ben = await app.visitor('ben', { now: 0 });
    const moveArrives = await app.hold(ben, '**/moves/me', { method: 'PUT' });
    await Promise.all([ben.waitForRequest((request) => request.method() === 'PUT'), handle(ben, UNDO).press('Alt+Home')]);
    for (const task of [ONBOARDING, DARK]) await toTop(ada, task);
    await expect(handle(ada, DARK), 'the moved handle').toBeFocused();
    moveArrives();
    await saved(ben, UNDO, 1);
    await news(ben);
    const all = [UNDO, DARK, ONBOARDING, EXPORT, SSO, FASTER, EMAILS, INVITE];
    await board(ben, all);
    await ada.reload();
    await board(ada, all);
    await expect(ada.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN the author opens the page, THEN every person is listed, the latest move first
    const author = await app.owner({ ...PHONE, now: Date.now() }), rows = author.locator('#owner-list li'), answer = author.locator('#owner-status');
    const listed = (moves) => expect(rows.locator('small:nth-of-type(1)'), 'all moves').toHaveText(moves, { useInnerText: true });
    const adas = `Moved “${DARK}” #4 → #1, just now`, shown = ' (the board shows this order)';
    await listed([`Moved “${UNDO}” #7 → #1, just now${shown}`, adas]);
    await app.shot('375-light-author');

    // WHEN Ben's row is removed, after a slip and a lost connection, THEN exactly his move goes, and his page no longer claims it
    await app.nearlyRemoveRow(author, rows.first());
    await app.removeRow(author, rows.first());
    await expect(answer, 'answer to Remove').toHaveText('Removed: the board is back to the order in the top row.');
    await listed([adas + shown]);
    await expect(rows.getByRole('button'), "Ada's Remove").toBeFocused();
    await board(author, [DARK, ONBOARDING, EXPORT, SSO, FASTER, EMAILS, INVITE, UNDO]);
    await news(ben);
    await expect(ben.locator('#mine-state'), 'own move').toHaveText("You haven't moved a task yet");

    // WHEN Ben moves again, THEN the author's list follows by itself
    await toTop(ben, SSO);
    await news(author);
    await listed([`Moved “${SSO}” #4 → #1, just now${shown}`, adas]);

    // WHEN the author's tab stays open for hours, THEN the ages go on with the next reading, and at once when the tab comes back
    const aged = (age) => recent(author, Array(2).fill(new RegExp(`^Visitor .* #4 → #1 ${age}$`)));
    await author.clock.setSystemTime(Date.now() + 3 * 3_600_000);
    await news(author);
    await aged('3 h ago');
    await listed([`Moved “${SSO}” #4 → #1, 3 h ago${shown}`, `Moved “${DARK}” #4 → #1, 3 h ago`]);
    await author.clock.setSystemTime(Date.now() + 5 * 3_600_000);
    await author.locator('body').dispatchEvent('visibilitychange');
    await aged('5 h ago');

    // WHEN the author asks for a reset, THEN only a yes to the question brings the board back to its start
    await button(author, 'Reset to the starting order').click();
    expect(stored(app).length, 'people with moves').toBe(2);
    await button(author, 'Yes, reset').click();
    await expect(answer, 'answer to Reset').toHaveText('Every move is removed.');
    await board(author, START);
    expect(stored(app), 'stored moves').toEqual([]);
});

test('no move is lost or claimed: no connection, a slow save, two tabs, a copy that cannot save', async ({ app }) => {
    // WHEN there is no connection, THEN the task goes back and the card says why
    const page = await app.open(PHONE), note = page.locator('#note'), alone = 'You can still arrange the tasks for yourself until you reload.';
    await ready(page);
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await page.context().setOffline(true);
    for (const key of ['Space', ...Array(7).fill('ArrowDown'), 'Space']) await handle(page, EXPORT).press(key);
    await expect(card(page, EXPORT).locator('.err'), 'error in the card').toHaveText("Couldn't reach BrewPage. Check your connection and try again.");
    await expect(card(page, EXPORT).locator('.err'), 'error in the card').toBeInViewport({ ratio: 1 });
    await board(page, START);
    await app.shot('375-light-error');
    await page.context().setOffline(false);

    // WHEN the next task is moved before the first is saved, and a third one in another tab, THEN all moves count
    const other = await app.tab(page), moveArrives = await app.hold(page, '**/moves/me', { method: 'PUT' });
    await ready(other);
    await Promise.all([page.waitForRequest((request) => request.method() === 'PUT'), drag(page, mouse(page), EXPORT, SSO)]);
    await drag(page, mouse(page), DARK, EXPORT);
    await handle(other, ONBOARDING).press('Alt+Home');
    moveArrives();
    await saved(page, DARK, 3);
    await saved(other, ONBOARDING, 1);

    // WHEN sharing fails once, THEN the page works; for longer, it says when to come back; on a copy that never shares, only that
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await board(page, [ONBOARDING, SSO, DARK, EXPORT, FASTER, EMAILS, INVITE, UNDO]);
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await expect(note, 'short failure').toHaveText(`Sharing moves is not available right now. Reload the page or try again later. ${alone}`);
    await app.withoutPageData(page);
    await expect(note, 'no saving at all').toHaveText(`This copy does not share moves. ${alone}`);
    await handle(page, SSO).press('Alt+ArrowUp');
    await notice(page, "Moved here only: moves can't be shared on this page.");
    await board(page, [SSO, EXPORT, DARK, FASTER, EMAILS, INVITE, UNDO, ONBOARDING]);
    expect(stored(app), 'stored moves').toEqual(['t3 #4 to #3: t8 t2 t3 t1 t4 t5 t6 t7']);

    // WHEN a move is refused and the visitor's phone saves another one, THEN the tab does not take that for its own: the same press again saves it
    const json = { code: 'STATE_RATE_LIMITED', message: 'Too much at once. Try again in a moment.' };
    await app.refuse(other, '**/moves/me', { method: 'PUT', status: 429, headers: { 'retry-after': '20' }, json });
    await handle(other, EMAILS).press('Alt+Home');
    await expect(card(other, EMAILS).locator('.err'), 'error in the card').toHaveText(json.message);
    const phone = await app.open(PHONE);
    await ready(phone);
    await toTop(phone, INVITE);
    await toTop(other, EMAILS);
    // WHEN the answer to its next move is lost, THEN another press on the same task counts too
    await app.lose(other, '**/moves/me', { method: 'PUT', times: 2 });
    for (const key of ['Alt+ArrowDown', 'Alt+Home']) await handle(other, EMAILS).press(key);
    await expect.poll(() => stored(app), 'stored moves').toEqual(['t5 #2 to #1: t5 t6 t8 t2 t3 t1 t4 t7']);
});

test('a browser that blocks cookies: the card says what saving needs, the task goes back', async ({ app }) => {
    const page = await app.open(PHONE);
    await app.withoutCookies(page);
    for (const task of [SSO, UNDO]) {
        await ready(page);
        await handle(page, task).press('Alt+Home');
        await expect(card(page, task).locator('.err'), 'error in the card').toHaveText('Saving needs cookies. Allow cookies for this page, then reload.');
        await board(page, START);
    }
});

test('works inside a frame on another page, a card leads to a related one', async ({ app }) => {
    const page = await app.open({ ...PHONE, framed: true }), backlog = page.frameLocator('iframe'), opened = card(backlog, EXPORT).locator('.meta');
    await ready(backlog);
    await app.shot('375-light-framed');
    await card(backlog, EXPORT).locator('.open').click();
    await expect(opened, 'opened card').toHaveText('Assignee A Ana Importance High Complexity 3 points', { useInnerText: true });
    await card(backlog, EXPORT).getByRole('button', { name: UNDO }).click();
    await expect(card(backlog, UNDO).locator('.desc'), 'related card').toBeInViewport();
    await card(backlog, UNDO).getByRole('button', { name: 'Move to top' }).click();
    await saved(backlog, UNDO, 1);
    expect(stored(app), 'stored moves').toEqual(['t7 #7 to #1: t7 t1 t2 t3 t4 t5 t6 t8']);

    // WHEN the keyboard takes it to the last place and back, in the hand or with Alt, THEN it stays in sight in this low window
    await handle(backlog, UNDO).focus();
    for (const [down, back, says] of [
        [['Space', ...Array(7).fill('ArrowDown')], 'Escape', 'Move cancelled.'],
        [Array(7).fill('Alt+ArrowDown'), 'Alt+Home', `Saved: “${UNDO}” is now #1.`],
    ]) {
        for (const key of down) await page.keyboard.press(key);
        await expect(number(backlog, UNDO), 'its number').toHaveText('8');
        await expect(handle(backlog, UNDO), 'the handle in use').toBeInViewport({ ratio: 1 });
        await page.keyboard.press(back);
        await notice(backlog, says);
    }

    // WHEN it is picked up by keyboard, but then its Down is pressed, THEN only that press counts
    for (const key of ['Space', 'ArrowDown', 'ArrowDown']) await handle(backlog, UNDO).press(key);
    await button(card(backlog, UNDO), 'Down').press('Enter');
    await saved(backlog, UNDO, 2);
    await board(backlog, [EXPORT, UNDO, SSO, DARK, FASTER, EMAILS, INVITE, ONBOARDING]);
});
