import { expect, matrix, test } from '../../tests/fixtures.js';

// One fixed Wednesday, so nothing here depends on when the test runs.
const now = '2026-06-10T10:00:00Z', WEEK = '2026-6-8';
const ANYTIME = ['Read 20 pages', 'Back up phone photos', 'Book a haircut'], WEDNESDAY = ['Pay the bills', 'Laundry', ...ANYTIME];

const button = (page, name) => page.getByRole('button', { name, exact: true });
const field = (page) => page.getByLabel('New task');
const day = (page) => page.getByLabel('Day', { exact: true });
const task = (page, text) => page.getByRole('checkbox', { name: text });
const stored = (app, all) => expect.poll(() => app.entries('tasks').map((entry) => entry.value), 'stored lists').toEqual(all);
const notice = (page, text) => expect(page.locator('#status'), 'notice').toHaveText(text);
const tick = (page, text) => task(page, text).check().then(() => notice(page, `Done: ${text}`));
const turnTo = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
const visit = (page, time) => page.clock.setSystemTime(time).then(() => page.reload());

const add = (page, text) => field(page).fill(text).then(() => button(page, 'Add').click());

// Delete asks first; the question, and rows that just moved, take a press half a second later.
async function remove(page, text, press) {
    await button(page, `Delete: ${text}`)[press]();
    await page.clock.fastForward(500);
    await button(page, `Sure? Delete: ${text}`).click();
    await page.clock.fastForward(500);
}

// The line of progress, the tasks in view and the ticked ones; Add is enabled once the saved list is back.
async function plan(page, progress, tasks, done) {
    await expect(button(page, 'Add'), 'page is ready').toBeEnabled();
    await expect(page.locator('#prog'), 'progress').toHaveText(progress);
    await expect(page.locator('#list .txt'), 'tasks').toHaveText(tasks);
    await expect(page.locator('#list li:has(:checked) .txt'), 'ticked tasks').toHaveText(done);
}

for (const { width, theme, act } of matrix((control) => control.tap(), (control) => control.press('Space'))) {
    test(`${width} px ${theme}: an own task and a tick stay after a reload`, async ({ app }) => {
        const page = await app.open({ width, theme, now });
        await plan(page, 'Today: 0 of 5 done', WEDNESDAY, []);
        await app.shot(`${width}-${theme}-start`);
        // WHEN the visitor adds a task of their own and ticks one of the plan
        await field(page).fill('Buy oat milk');
        await act(button(page, 'Add'));
        await notice(page, 'Added to today.');
        await act(task(page, 'Pay the bills'));
        await notice(page, 'Done: Pay the bills');
        // THEN both are there, also after a reload
        const tasks = ['Pay the bills', 'Laundry', 'Buy oat milk', ...ANYTIME];
        await plan(page, 'Today: 1 of 6 done', tasks, ['Pay the bills']);
        await expect(page.locator('.fly'), 'marks over the numbers').toHaveCount(0);
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await plan(page, 'Today: 1 of 6 done', tasks, ['Pay the bills']);
        await stored(app, [{ v: 1, w: WEEK, t: [[1, 'Buy oat milk', 'wed', 0]], x: ['p5'] }]);
    });
}

test('plans the week, clears what is done and starts a new week with the given tasks open', async ({ app }) => {
    const page = await app.open({ now });
    await button(page, 'Clear done').click();
    await notice(page, 'Nothing is done yet.');
    // WHEN the visitor adds a task for Friday in Today, THEN the notice says where it is
    await day(page).selectOption('Friday');
    await add(page, 'Buy train tickets');
    await notice(page, 'Added to Friday. Press Week to see it.');
    await button(page, 'Week').click();
    await expect(page.locator('#list h2 > span'), 'groups').toHaveText(['Monday', 'Tuesday', 'WednesdayToday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Anytime']);
    // WHEN they add two more and in All do one by keyboard, THEN the next one has the focus
    for (const text of ['Pack a bag', 'Charge the camera']) await add(page, text);
    await button(page, 'All').click();
    await task(page, 'Buy train tickets').press('Space');
    await expect(task(page, 'Pack a bag'), 'the next row').toBeFocused();
    // WHEN they press one of the plan twice, quickly, THEN only this one joins the done ones; the days stand in one column
    await page.clock.fastForward(500);
    await page.getByText('Water the plants').dblclick();
    await expect(page.locator('#list section').last().locator('label'), 'done').toHaveText(['Water the plantsTue', 'Buy train ticketsFri']);
    await expect(page.locator('#prog'), 'progress').toHaveText('All tasks: 2 of 20 done');
    expect(await page.locator('#g0 + .tasks .chip').evaluateAll((days) => new Set(days.map((day) => day.getBoundingClientRect().right)).size), 'columns of days').toBe(1);
    // WHEN Delete is pressed twice, quickly, THEN it only asks; the next press deletes
    await page.clock.fastForward(500);
    await remove(page, 'Pack a bag', 'dblclick');
    await notice(page, 'Deleted: Pack a bag');
    // WHEN Enter is pressed twice on Clear done, THEN the second one lands on the harmless answer
    for (const name of ['Clear done', 'Keep them']) await button(page, name).press('Enter');
    await expect(button(page, 'Clear done'), 'back at the start').toBeFocused();
    // WHEN they clear what is done, THEN question and notice say what is deleted and what is only unticked
    await button(page, 'Clear done').click();
    await expect(page.locator('#clear-q'), 'question').toHaveText('Delete 1 done task of your own and untick 1 ready-made task, on all days?');
    await button(page, 'Yes, clear').click();
    await notice(page, 'Deleted 1 done task of your own and unticked 1 ready-made task.');
    const own = [3, 'Charge the camera', 'fri', 0];
    await stored(app, [{ v: 1, w: WEEK, t: [own], x: [] }]);
    // WHEN the page stays open past midnight, THEN Today is Thursday
    await button(page, 'Today').click();
    await tick(page, 'Read 20 pages');
    await page.clock.fastForward('24:00:00');
    const thursday = ['Grocery run: fruit, eggs, bread', 'Reply to open emails', ...ANYTIME];
    await plan(page, 'Today: 1 of 5 done', thursday, ['Read 20 pages']);
    await expect(day(page).locator('option', { hasText: 'today' }), 'today in the day picker').toHaveText('Thursday (today)');
    // WHEN a week goes by, on the open page or before a reload, THEN the plan is open again and the own task still there
    await page.clock.fastForward(7 * 864e5);
    await plan(page, 'Today: 0 of 5 done', thursday, []);
    await tick(page, 'Reply to open emails');
    await stored(app, [{ v: 1, w: '2026-6-15', t: [own], x: ['p8'] }]);
    await visit(page, '2026-06-26T10:00:00Z');
    await plan(page, 'Today: 0 of 6 done', ['Plan a dinner with friends', 'Tidy the desk', 'Charge the camera', ...ANYTIME], []);
    // WHEN they tick on Monday, fly west into Sunday and add a task there, THEN the tick is still there on Monday
    await visit(page, '2026-06-29T08:00:00Z');
    await tick(page, 'Read 20 pages');
    await page.clock.setSystemTime('2026-06-28T18:00:00Z');
    await add(page, 'Unpack');
    await notice(page, 'Added to today.');
    await visit(page, '2026-06-29T18:00:00Z');
    await expect(page.locator('#prog'), 'progress').toHaveText('Today: 1 of 6 done');
});

test('two visitors plan apart, one inside a frame; the author sees counts, never the words, and removes one', async ({ app }) => {
    // GIVEN Ada has a secret task and did one of the plan
    const phone = { width: 375, now }, ada = await app.visitor('ada', phone);
    await add(ada, 'Surprise party for Ben');
    await tick(ada, 'Laundry');
    // WHEN Ben opens it inside a frame on another page, THEN he has the plain plan and nothing of the author's
    const ben = (await app.visitor('ben', { ...phone, framed: true })).frameLocator('iframe');
    await plan(ben, 'Today: 0 of 5 done', WEDNESDAY, []);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await app.shot('375-light-framed');
    await tick(ben, 'Read 20 pages');
    // WHEN the author opens the page, THEN there is one line of counts per visitor, the newest first
    const author = await app.owner(phone), rows = author.locator('#owner-list li');
    const both = [/^Visitor \w{6}1 of 17 done · 0 own tasksRemove$/, /^Visitor \w{6}1 of 18 done · 1 own taskRemove$/];
    await expect(rows, 'all lists').toHaveText(both);
    await app.shot('375-light-author');
    // WHEN the author double-clicks Remove on Ben's list, THEN it only asks and 4 seconds later the question is gone
    const remove = rows.first().getByRole('button');
    await remove.dblclick();
    await expect(remove, 'the question').toHaveAccessibleName(/^Sure\? Remove the list of Visitor \w{6}$/);
    await author.clock.fastForward(4000);
    await expect(rows, 'all lists').toHaveText(both);
    // WHEN they press it and half a second later the question, THEN only Ben's list is gone and the next Remove has the focus
    await remove.click();
    await author.clock.fastForward(500);
    await remove.click();
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(rows.getByRole('button'), 'the next Remove').toBeFocused();
    await stored(app, [{ v: 1, w: WEEK, t: [[1, 'Surprise party for Ben', 'wed', 0]], x: ['p6'] }]);
});

test('an empty, a too long and a refused task are named, nothing typed is lost, not between two tabs either', async ({ app }) => {
    const page = await app.open({ width: 375, now }), other = await page.context().newPage(), error = page.locator('.err');
    await other.goto(page.url());
    await plan(other, 'Today: 0 of 5 done', WEDNESDAY, []);
    await add(page, '   ');
    await expect(error, 'error under the field').toHaveText('Type a task first.');
    await app.shot('375-light-error');
    await field(page).fill('x'.repeat(80));
    await expect(error, 'limit').toHaveText('A task holds 80 characters at most.');
    // WHEN the server refuses a new task and then a tick, THEN its answer shows, the text is back and the tick is not
    const message = 'Saving is not available right now.', refused = `Your change was not saved. ${message} Try again later.`;
    await page.route('**/_bp/state/v1/tasks/*', (route) => route.fulfill({ status: 503, json: { status: 503, code: 'STATE_UNAVAILABLE', message } }), { times: 2 });
    app.expectError(/status of 503/);
    await add(page, 'Renew passport');
    await expect(error, 'error under the field').toHaveText(refused);
    await expect(field(page), 'text of the refused task').toHaveValue('Renew passport');
    await page.getByText('Laundry', { exact: true }).click();
    await expect(page.locator('li .err'), 'error under the task').toHaveText(refused);
    await plan(page, 'Today: 0 of 5 done', WEDNESDAY, []);
    await stored(app, []);
    // WHEN they pick a day and reload the tab before adding it, THEN text and day are still there
    await day(page).selectOption('Friday');
    await page.reload();
    await expect(day(page), 'day not added yet').toHaveValue('fri');
    await expect(field(page), 'text not added yet').toHaveValue('Renew passport');
    await day(page).selectOption('Wednesday (today)');
    // WHEN they press Add once more, turn to the other tab before that is saved and tick a task there, THEN both tabs keep both
    const { promise: freed, resolve: save } = Promise.withResolvers();
    await page.route('**/_bp/state/v1/tasks/*', (route) => freed.then(() => route.continue()), { times: 1 });
    await task(other, 'Laundry').focus();
    await button(page, 'Add').click();
    const tasks = ['Pay the bills', 'Laundry', 'Renew passport', ...ANYTIME];
    await plan(other, 'Today: 0 of 6 done', tasks, []);
    await expect(task(other, 'Laundry'), 'the task in hand').toBeFocused();
    await turnTo(other);
    await tick(other, 'Laundry');
    save();
    await notice(page, 'Added to today.');
    for (const one of [page, other]) await plan(one, 'Today: 1 of 6 done', tasks, ['Laundry']);
    await stored(app, [{ v: 1, w: WEEK, t: [[1, 'Renew passport', 'wed', 0]], x: ['p6'] }]);
});

test('a copy without Page data keeps the list in this browser, also one saved without its week, until saving is back', async ({ app }) => {
    const page = await app.open({ width: 375, now });
    await add(page, 'Renew passport');
    await notice(page, 'Added to today.');
    await page.evaluate(() => localStorage.setItem(`bp-todo-planner:${location.pathname}`, '{"v":1,"t":[[1,"Buy oat milk","wed",0],[2,"Post a letter","wed",1]],"x":["p6"]}'));
    await app.withoutPageData(page);
    await plan(page, 'Today: 2 of 7 done', ['Pay the bills', 'Laundry', 'Buy oat milk', 'Post a letter', ...ANYTIME], ['Laundry', 'Post a letter']);
    // WHEN a week goes by, THEN what was done last week counts no longer, the own task stands in All; deleted there, the focus stays near
    await visit(page, '2026-06-17T10:00:00Z');
    const tasks = ['Pay the bills', 'Laundry', 'Buy oat milk', ...ANYTIME];
    await plan(page, 'Today: 0 of 6 done', tasks, []);
    await button(page, 'All').click();
    await expect(page.locator('#list section').last().locator('.txt'), 'done').toHaveText(['Post a letter']);
    await remove(page, 'Post a letter', 'click');
    await expect(task(page, 'Book a haircut'), 'the row above').toBeFocused();
    await button(page, 'Today').click();
    await task(page, 'Read 20 pages').check();
    await page.reload();
    await plan(page, 'Today: 1 of 6 done', tasks, ['Read 20 pages']);
    await expect(page.locator('#note'), 'note').toHaveText('Your tasks and ticks stay in this browser only.');
    await expect(page.getByText('What you enter is saved on BrewPage'), 'who can read it').toBeHidden();
    await stored(app, [{ v: 1, w: WEEK, t: [[1, 'Renew passport', 'wed', 0]], x: [] }]);
    // WHEN they add the saved task once more and saving fails twice, THEN the note says until when the list is kept here
    await add(page, 'Renew passport');
    let failures = 3;
    app.expectError(/status of 503/);
    await page.unroute('**/_bp/state/v1');
    await page.context().route('**/_bp/state/v1', (route) => (failures-- > 0 ? route.fulfill({ status: 503 }) : route.fallback()));
    await page.reload();
    await expect(page.locator('#note'), 'note').toHaveText('Saving on BrewPage is not available right now. Reload the page or try again later. Until then your tasks and ticks are kept in this browser.');
    // WHEN it fails once and is back in a new tab, THEN the task stands there once, beside what is new, and the first tab still shows all
    const other = await page.context().newPage();
    await other.goto(page.url());
    await notice(other, 'Saved.');
    await stored(app, [{ v: 1, w: '2026-6-15', t: [[1, 'Renew passport', 'wed', 0], [2, 'Buy oat milk', 'wed', 0]], x: ['p15'] }]);
    await turnTo(page);
    await plan(page, 'Today: 1 of 7 done', tasks.toSpliced(3, 0, 'Renew passport'), ['Read 20 pages']);
});
