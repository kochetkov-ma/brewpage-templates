import { expect, matrix, test } from '../../tests/fixtures.js';

// One fixed Wednesday, so nothing here depends on when the test runs.
const PHONE = { width: 375, now: '2026-06-10T10:00:00Z' }, WEEK = '2026-6-8', TASKS = '**/_bp/state/v1/tasks/*';
const ANYTIME = ['Read 20 pages', 'Back up phone photos', 'Book a haircut'], WEDNESDAY = ['Pay the bills', 'Laundry', ...ANYTIME];

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const field = (page) => page.getByLabel('New task');
const day = (page) => page.getByLabel('Day', { exact: true });
const task = (page, text) => page.getByRole('checkbox', { name: text });
const stored = (app, all) => expect.poll(() => app.entries('tasks').map((entry) => entry.value), 'stored lists').toEqual(all);
const notice = (page, text) => expect(page.locator('#status'), 'notice').toHaveText(text);
const add = (page, text) => field(page).fill(text).then(() => button(page, 'Add').click());
const tick = (page, text) => task(page, text).check().then(() => notice(page, `Done: ${text}`));
const turnTo = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

// The line of progress, the tasks in view and the ticked ones; Add is enabled once the saved list is back.
async function plan(page, progress, tasks, done) {
    await expect(button(page, 'Add'), 'page is ready').toBeEnabled();
    await expect(page.locator('#prog'), 'progress').toHaveText(progress);
    await expect(page.locator('#list .txt'), 'tasks').toHaveText(tasks);
    await expect(page.locator('#list li:has(:checked) .txt'), 'ticked tasks').toHaveText(done);
}

for (const { width, theme, act } of matrix((control) => control.tap(), (control) => control.press('Space'))) {
    test(`${width} px ${theme}: an own task and a tick stay after a reload`, async ({ app }) => {
        const page = await app.open({ ...PHONE, width, theme });
        await plan(page, 'Today: 0 of 5 done', WEDNESDAY, []);
        await app.shot(`${width}-${theme}-start`);
        // WHEN the visitor adds a task of their own and ticks one of the plan
        await field(page).fill('Buy oat milk');
        await act(button(page, 'Add'));
        await act(task(page, 'Pay the bills'));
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
    const page = await app.open({ ...PHONE, width: 1280 }), done = page.locator('#list section').last().locator('label');
    // WHEN the visitor adds a task for Friday in Today, THEN the notice says where it is
    await day(page).selectOption('Friday');
    await add(page, 'Buy train tickets');
    await notice(page, 'Added to Friday. Press Week to see it.');
    await button(page, 'Week').click();
    await expect(page.locator('#list h2 > span'), 'groups')
        .toHaveText(['Monday', 'Tuesday', 'WednesdayToday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Anytime']);
    for (const text of ['Pack a bag', 'Charge the camera']) await add(page, text);
    await tick(page, 'Buy train tickets');
    // WHEN they press one of the plan in All twice, quickly, THEN only this one joins the done ones
    await button(page, 'All').click();
    await page.getByText('Water the plants').dblclick();
    await expect(done, 'done').toHaveText(['Water the plantsTue', 'Buy train ticketsFri']);
    await expect(page.locator('#prog'), 'progress').toHaveText('All tasks: 2 of 20 done');
    // WHEN Delete is pressed twice, quickly, THEN it only asks; the next press deletes
    await page.clock.fastForward(500); // Rows that have just moved take no press for half a second.
    await button(page, 'Delete: Pack a bag').dblclick();
    await page.clock.fastForward(500);
    await button(page, 'Sure? Delete: Pack a bag').click();
    // WHEN Clear done is pressed twice, quickly, THEN it only asks; question and notice say what is deleted and what is only unticked
    await button(page, 'Clear done').dblclick();
    await expect(page.locator('#clear-q'), 'question').toHaveText('Delete 1 done task of your own and untick 1 ready-made task, on all days?');
    await button(page, 'Keep them').click();
    await expect(done, 'done').toHaveText(['Water the plantsTue', 'Buy train ticketsFri']);
    for (const name of ['Clear done', 'Yes, clear']) await button(page, name).click();
    await notice(page, 'Deleted 1 done task of your own and unticked 1 ready-made task.');
    // WHEN the page stays open past midnight, THEN Today is Thursday and what was done stays done
    await add(page, 'Post a letter');
    for (const text of ['Post a letter', 'Read 20 pages']) await page.clock.fastForward(500).then(() => tick(page, text));
    await button(page, 'Today').click();
    await page.clock.fastForward('24:00:00');
    const thursday = ['Grocery run: fruit, eggs, bread', 'Reply to open emails', ...ANYTIME];
    await plan(page, 'Today: 1 of 5 done', thursday, ['Read 20 pages']);
    await expect(day(page).locator('option', { hasText: 'today' }), 'today in the day picker').toHaveText('Thursday (today)');
    // WHEN a week goes by, THEN the plan is open again, also after a reload, and both own tasks are still there
    await page.clock.fastForward(7 * 864e5);
    await plan(page, 'Today: 0 of 5 done', thursday, []);
    await page.reload();
    await tick(page, 'Reply to open emails');
    await button(page, 'All').click();
    await expect(done, 'done').toHaveText(['Reply to open emailsThu', 'Post a letterFri']);
    await stored(app, [{ v: 1, w: '2026-6-15', t: [[3, 'Charge the camera', 'fri', 0], [4, 'Post a letter', 'fri', 2]], x: ['p8'] }]);
});

test('two visitors plan apart, one inside a frame; the author sees counts, never the words, and removes one', async ({ app }) => {
    // GIVEN Ada has a secret task and did one of the plan
    const ada = await app.visitor('ada', PHONE);
    await add(ada, 'Surprise party for Ben');
    await tick(ada, 'Laundry');
    // WHEN Ben opens it inside a frame on another page, THEN he has the plain plan and nothing of the author's
    const ben = (await app.visitor('ben', { ...PHONE, framed: true })).frameLocator('iframe');
    await plan(ben, 'Today: 0 of 5 done', WEDNESDAY, []);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await app.shot('375-light-framed');
    await tick(ben, 'Read 20 pages');
    // WHEN the author opens the page, THEN there is one line of counts per visitor, the newest first
    const author = await app.owner(PHONE), rows = author.locator('#owner-list li');
    await expect(rows, 'all lists').toHaveText([/^Visitor \w{6}1 of 17 done · 0 own tasksRemove$/, /^Visitor \w{6}1 of 18 done · 1 own taskRemove$/]);
    await app.shot('375-light-author');
    // WHEN the author removes the newest, after a slip and a lost connection, THEN only Ben's list is gone
    await app.nearlyRemoveRow(author, rows.first());
    await app.removeRow(author, rows.first());
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(rows.getByRole('button'), 'the next Remove').toBeFocused();
    await stored(app, [{ v: 1, w: WEEK, t: [[1, 'Surprise party for Ben', 'wed', 0]], x: ['p6'] }]);
});

test('a refused task or tick is named, nothing typed is lost, not between two tabs either', async ({ app }) => {
    const page = await app.open(PHONE), other = await app.tab(page), error = page.locator('.err');
    await plan(other, 'Today: 0 of 5 done', WEDNESDAY, []);
    await add(page, '   ');
    await expect(error, 'error under the field').toHaveText('Type a task first.');
    await app.shot('375-light-error', page);
    // WHEN the server refuses a new task and then a tick, THEN its answer shows, the text is back and the tick is not
    const message = 'Saving is not available right now.', refused = `Your change was not saved. ${message} Try again later.`;
    await app.refuse(page, TASKS, { method: 'PUT', times: 2, json: { code: 'STATE_UNAVAILABLE', message } });
    await add(page, 'Renew passport');
    await expect(error, 'error under the field').toHaveText(refused);
    await page.getByText('Laundry', { exact: true }).click();
    await expect(page.locator('li .err'), 'error under the task').toHaveText(refused);
    await plan(page, 'Today: 0 of 5 done', WEDNESDAY, []);
    // WHEN they pick a day and reload the tab before adding it, THEN text and day are still there
    await day(page).selectOption('Friday');
    await page.reload();
    await expect(day(page), 'day not added yet').toHaveValue('fri');
    await expect(field(page), 'text not added yet').toHaveValue('Renew passport');
    await day(page).selectOption('Wednesday (today)');
    // WHEN they press Add once more, turn to the other tab before that is saved and tick a task there, THEN both tabs keep both
    const goes = await app.hold(page, TASKS, { method: 'PUT', times: 1 }), tasks = ['Pay the bills', 'Laundry', 'Renew passport', ...ANYTIME];
    await button(page, 'Add').click();
    await plan(other, 'Today: 0 of 6 done', tasks, []);
    await turnTo(other);
    await tick(other, 'Laundry');
    goes();
    await notice(page, 'Added to today.');
    for (const tab of [page, other]) await plan(tab, 'Today: 1 of 6 done', tasks, ['Laundry']);
    await stored(app, [{ v: 1, w: WEEK, t: [[1, 'Renew passport', 'wed', 0]], x: ['p6'] }]);
    // WHEN the same visitor adds, ticks and deletes on a phone, this page in sight, THEN the next task added here keeps all of it
    const phone = await app.open(PHONE);
    await add(phone, 'Call the plumber');
    await tick(phone, 'Pay the bills');
    await button(phone, 'Delete: Renew passport').click();
    await phone.clock.fastForward(500);
    await button(phone, 'Sure? Delete: Renew passport').click();
    await stored(app, [{ v: 1, w: WEEK, t: [[2, 'Call the plumber', 'wed', 0]], x: ['p6', 'p5'] }]);
    await add(page, 'Buy stamps');
    await stored(app, [{ v: 1, w: WEEK, t: [[2, 'Call the plumber', 'wed', 0], [3, 'Buy stamps', 'wed', 0]], x: ['p6', 'p5'] }]);
    await plan(page, 'Today: 2 of 7 done', ['Pay the bills', 'Laundry', 'Call the plumber', 'Buy stamps', ...ANYTIME], ['Pay the bills', 'Laundry']);
    // WHEN the page closes with two long tasks unsaved and the phone fills the list, THEN each Delete here works, and all is saved once it fits
    const long = Array.from({ length: 171 }, (_, i) => [i + 1, `${i + 1} `.padEnd(80, 'x'), 'wed', 0]), full = { v: 1, w: WEEK, t: long.slice(0, 169), x: [] };
    const no = 'Your list is full. Delete some tasks or clear done ones to add more.';
    const line = async (text) => { for (const tab of [page, other]) await expect(tab.locator('#saved'), 'line below the list').toHaveText(text); };
    const save = (tab, list) => tab.evaluate(async (value) => (await bp.state()).col('tasks').set('me', value), list);
    const asks = page.waitForRequest(TASKS);
    await app.hold(page, TASKS, { times: 1 });
    for (const [, text] of long.slice(169)) await add(page, text);
    await asks;
    await save(phone, full);
    app.expectError(/status of 413/);
    for (const tab of [page, other]) {
        await tab.reload();
        await expect(tab.locator('.err'), 'error under the field').toHaveText(no);
    }
    for (const [id, text] of long.slice(0, 2)) {
        await expect(error, 'error under the field').toHaveText(no);
        await line('');
        await page.clock.fastForward(500);
        await button(page, `Delete: ${text}`).click();
        await page.clock.fastForward(500);
        await button(page, `Sure? Delete: ${text}`).click();
        await expect(page.locator('#prog'), 'progress').toHaveText(`Today: 0 of ${176 - id} done`);
    }
    await notice(page, `Deleted: ${long[1][1]}`);
    await line('Saved for this browser.');
    await expect(other.locator('.err'), 'error in the other tab').toHaveCount(0);
    await stored(app, [{ ...full, t: long.slice(2) }]);
    // WHEN long tasks fill the list, THEN the last one that fits is saved, the next one is refused, and a reload keeps the full list
    await save(page, { ...full, t: long.slice(0, 168) });
    await page.reload();
    await add(page, long[168][1]);
    await notice(page, 'Added to today.');
    await add(page, long[169][1]);
    await expect(error, 'error under the field').toHaveText(no);
    await page.reload();
    await expect(page.locator('#prog'), 'progress').toHaveText('Today: 0 of 174 done');
    await stored(app, [full]);
});

test('a copy that cannot save keeps the list in this browser, until saving is back', async ({ app }) => {
    // GIVEN a task added on a visit whose first request failed
    const page = await app.open(PHONE), note = page.locator('#note');
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await add(page, 'Renew passport');
    await notice(page, 'Added to today.');
    // WHEN the copy never saves, THEN it says so, keeps the list in this browser and promises nothing else
    await app.withoutPageData(page);
    for (const text of ['Buy oat milk', 'Renew passport']) await add(page, text);
    await tick(page, 'Read 20 pages');
    await page.reload();
    const kept = ['Today: 1 of 7 done', ['Pay the bills', 'Laundry', 'Buy oat milk', 'Renew passport', ...ANYTIME], ['Read 20 pages']];
    await plan(page, ...kept);
    await expect(note, 'note').toHaveText('Your tasks and ticks stay in this browser only.');
    await expect(page.getByText('What you enter is saved on BrewPage'), 'who can read it').toBeHidden();
    // WHEN saving fails for longer, THEN the note says until when the list is kept here
    await page.unroute('**/_bp/state/v1');
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await expect(note, 'note')
        .toHaveText('Saving on BrewPage is not available right now. Reload the page or try again later. Until then your tasks and ticks are kept in this browser.');
    // WHEN it is back in a new tab, THEN the task added twice stands there once, beside what is new, and the first tab still shows all
    const other = await app.tab(page);
    await notice(other, 'Saved.');
    await stored(app, [{ v: 1, w: WEEK, t: [[1, 'Renew passport', 'wed', 0], [2, 'Buy oat milk', 'wed', 0]], x: ['p15'] }]);
    await turnTo(page);
    await plan(page, ...kept);
});

test('a plan with the weekdays written out shows its good tasks, one that cannot be read says so and still takes own ones', async ({ app }) => {
    // GIVEN a plan whose author wrote the days in words, repeated an id, left out a text and an id, and typed markup
    const page = await app.open(PHONE);
    const mistakes = '{"id":"a","text":"Swim","day":"wed"},{"id":"b","text":" ","day":"wed"},{"text":"Row","day":"wed"}';
    const own = `[{"id":"a","text":"<b>Run</b>","day":"Wednesday"},${mistakes},{"id":"c","text":"Rest","day":" FRI "},{"id":"d","text":"Read","day":"someday"}]`;
    await app.edited(page, 'plan', () => own);
    await plan(page, 'Today: 0 of 2 done', ['<b>Run</b>', 'Read'], []);
    await button(page, 'All').click();
    await expect(page.locator('#list label'), 'tasks and their days').toHaveText(['<b>Run</b>Wed', 'RestFri', 'ReadAny']);
    // WHEN the last bracket is missing, THEN the page says that it could not read the plan and keeps a task of the visitor's own
    await app.edited(page, 'plan', () => own.slice(0, -1));
    await expect(page.locator('#note'), 'note').toHaveText("This page's plan couldn't be read, so only your own tasks show.");
    await add(page, 'Buy oat milk');
    await plan(page, 'Today: 0 of 1 done', ['Buy oat milk'], []);
    await stored(app, [{ v: 1, w: WEEK, t: [[1, 'Buy oat milk', 'wed', 0]], x: [] }]);
});

test('a browser that blocks its storage: the page says how long the list lasts and still takes tasks and ticks', async ({ app }) => {
    const page = await app.open(PHONE);
    await app.withoutStorage(page);
    await expect(page.locator('#note, #saved'), 'lines about saving').toHaveText(['Your changes last until you close this page.', '']);
    await add(page, 'Buy oat milk');
    await tick(page, 'Laundry');
    await plan(page, 'Today: 1 of 6 done', ['Pay the bills', 'Laundry', 'Buy oat milk', ...ANYTIME], ['Laundry']);
});
