import { expect, matrix, test } from '../../tests/fixtures.js';

// One fixed Wednesday, so nothing here depends on when the test runs.
const NOW = '2026-06-10T10:00:00Z', TODAY = 'Wednesday, June 10, today';
const CHECKS = '**/_bp/state/v1/checks/*', REFUSAL = { code: 'STATE_UNAVAILABLE', message: 'Saving is not available right now.' };

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const day = (page, habit, date = TODAY) => button(page, `${habit}, ${date}`);
const stored = (app, all) => expect.poll(() => app.entries('checks').map((entry) => entry.value), 'stored checks').toEqual(all);
const saved = (page) => expect(page.locator('#status'), 'notice').toHaveText('Saved.');
const open = (app, options) => app.open({ now: NOW, width: 375, ...options });
const turnTo = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
// A dash stands there until saved checks are back, so a number means the page is ready.
const doneToday = (page, count) => expect(page.locator('.sum:visible'), 'done today').toHaveText(`${count} of 5 done today`);

// One habit of the week view: how many of its seven days are checked and the streaks beside its name.
async function habit(page, name, checked, streak, best) {
    const row = page.getByRole('listitem').filter({ hasText: name });
    await expect(row.getByRole('button', { pressed: true }), `checked days of ${name}`).toHaveCount(checked);
    await expect(row.locator('.st'), `streaks of ${name}`).toHaveText(`${streak} day streak best ${best}`);
}

for (const { width, theme, act: check } of matrix((control) => control.tap(), (control) => control.press('Space'))) {
    test(`${width} px ${theme}: checked days make a streak and stay after a reload`, async ({ app }) => {
        // GIVEN five habits nobody has checked, the week ending today
        const page = await open(app, { width, theme });
        await doneToday(page, 0);
        await expect(page.locator('#whead span'), 'days of the week view').toHaveText(['Thu4', 'Fri5', 'Sat6', 'Sun7', 'Mon8', 'Tue9', 'Wed10']);
        await habit(page, 'Workout', 0, 0, 0);
        await app.shot(`${width}-${theme}-start`);
        // WHEN the visitor checks one habit for yesterday and today and another for today
        await check(day(page, 'Workout', 'Tuesday, June 9'));
        await check(day(page, 'Workout'));
        await check(day(page, 'Read 20 pages'));
        // THEN the streaks grow, also after a reload
        await stored(app, [{ start: '2026-06-09', h: { h1: '3', h2: '2' } }]);
        await saved(page);
        await expect(page.locator('.fly'), 'marks over the numbers').toHaveCount(0);
        await app.shot(`${width}-${theme}-done`);
        const answer = await app.hold(page, CHECKS, { method: 'GET', times: 1 });
        await page.reload();
        // WHEN that takes long, THEN the page says so and no day has moved once the checks are there
        await expect(page.getByText('Loading your checks...', { exact: true }), 'word while it loads').toBeInViewport({ ratio: 1 });
        const place = await day(page, 'Workout').boundingBox();
        answer();
        await doneToday(page, 2);
        await habit(page, 'Workout', 2, 2, 2);
        expect(await day(page, 'Workout').boundingBox(), 'place of a day').toEqual(place);
    });
}

test('a streak waits for today, breaks after a missed day and counts across months', async ({ app }) => {
    // GIVEN three days in a row, a gap, then yesterday and today
    const page = await open(app, { width: 1280 }), facts = page.locator('.facts dd');
    for (const date of ['Friday, June 5', 'Saturday, June 6', 'Sunday, June 7', 'Tuesday, June 9', TODAY]) await day(page, 'Workout', date).click();
    await habit(page, 'Workout', 5, 2, 3);
    // WHEN the page stays open past midnight, THEN its week moves on and the streak waits for the new day
    await page.clock.fastForward('24:00:00');
    await expect(page.locator('#whead span').last(), 'last day of the week').toHaveText('Thu11');
    await habit(page, 'Workout', 5, 2, 3);
    // WHEN that day passes without a check, THEN the streak is over and the best one stays
    await page.clock.fastForward('24:00:00');
    await expect(page.locator('#whead span').last(), 'last day of the week').toHaveText('Fri12');
    await habit(page, 'Workout', 4, 0, 3);
    // WHEN the visitor turns to the month, THEN it counts the days so far and no day ahead can be checked
    await button(page, 'Month').click();
    await expect(facts, 'days done, streak, best').toHaveText(['5 of 12', '0', '3']);
    await expect(day(page, 'Workout', 'Saturday, June 13'), 'tomorrow').toBeDisabled();
    // WHEN they check the last day of May and the first four of June, THEN one run of eight spans both months, also after a reload
    for (const date of ['Monday, June 1', 'Tuesday, June 2', 'Wednesday, June 3', 'Thursday, June 4']) await day(page, 'Workout', date).click();
    await button(page, 'Previous month').click();
    await day(page, 'Workout', 'Sunday, May 31').click();
    await expect(facts, 'days done, streak, best').toHaveText(['1 of 31', '0', '8']);
    await page.getByLabel('Habit', { exact: true }).selectOption('Read 20 pages');
    await expect(facts, 'numbers of the other habit').toHaveText(['0 of 31', '0', '0']);
    await stored(app, [{ start: '2026-05-28', h: { h1: '8f73' } }]);
    await page.reload();
    await habit(page, 'Workout', 4, 0, 8);
    // WHEN all five were done on every day for 35 years, as much as one entry holds, THEN today's check still fits, also after a reload
    const all = 'f'.repeat(3263), long = { start: '1990-09-18', h: { h1: `${all.slice(1)}7`, h2: all, h3: all, h4: all, h5: all } };
    await page.evaluate(async (entry) => (await bp.state()).col('checks').set('me', entry), long);
    await page.reload();
    await day(page, 'Workout', 'Friday, June 12, today').click();
    await saved(page);
    await stored(app, [{ ...long, h: { ...long.h, h1: all } }]);
    await page.reload();
    await habit(page, 'Workout', 7, 13052, 13052);
});

test('a habit list with mistakes in it shows its good habits only, one that cannot be read says that it is empty', async ({ app }) => {
    // GIVEN a list whose author repeated an id, left out a name and an id, and typed markup
    const page = await open(app), sum = page.locator('.sum:visible');
    const list = '[{"id":"h1","name":"<b>Run</b>"},{"id":"h1","name":"Swim"},{"id":"h2","name":" "},{"name":"Row"},{"id":"h3","name":"Stretch"}]';
    await app.edited(page, 'habits', () => list);
    await expect(page.locator('#list .hname'), 'habits').toHaveText(['<b>Run</b>', 'Stretch']);
    await day(page, 'Stretch').click();
    await expect(sum, 'done today').toHaveText('1 of 2 done today');
    // WHEN the last bracket is missing, THEN the page says that there are no habits
    await app.edited(page, 'habits', () => list.slice(0, -1));
    await expect(page.locator('#list > li'), 'habits').toHaveText(['No habits on this page yet.']);
    await expect(sum, 'done today').toHaveText('0 of 0 done today');
});

test('a browser that blocks its storage: the page says how long checks last and still takes them', async ({ app }) => {
    const page = await open(app), says = 'Your checks last until you reload.';
    await app.withoutStorage(page);
    await expect(page.locator('#note, #saved-line'), 'lines about saving').toHaveText([says, says]);
    await day(page, 'Workout').click();
    await doneToday(page, 1);
    await expect(page.locator('#status'), 'notice').toHaveText('');
});

test('two visitors track apart, one inside a frame; the author sees counts and removes one', async ({ app }) => {
    // GIVEN Ada did two habits today and took one check back
    const ada = await open(app);
    for (const name of ['Workout', 'Read 20 pages', 'Workout']) await day(ada, name).click();
    await doneToday(ada, 1);
    await stored(app, [{ start: '2026-06-10', h: { h2: '1' } }]);
    // WHEN Ben opens it inside a frame on another page, THEN nothing is checked and nothing of the author's is there
    const ben = (await open(app, { visitor: 'ben', framed: true })).frameLocator('iframe');
    await doneToday(ben, 0);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await app.shot('375-light-framed');
    for (const name of ['Workout', 'Lights out by 11 pm']) await day(ben, name).click();
    await habit(ben, 'Workout', 1, 1, 1);
    await stored(app, [{ start: '2026-06-10', h: { h2: '1' } }, { start: '2026-06-10', h: { h1: '1', h5: '1' } }]);
    // WHEN the author opens the page, THEN there is one line of counts per visitor, the newest first
    const author = await open(app, { visitor: 'owner' }), rows = author.locator('#owner-list li');
    await expect(rows, 'all trackers').toHaveText([
        /^Visitor \w{6} 2 habits 2 checks just now Remove$/, /^Visitor \w{6} 1 habit 1 check just now Remove$/,
    ]);
    await app.shot('375-light-author');
    // WHEN the author removes the newest, after a slip and a lost connection, THEN only Ben's checks are gone
    await app.nearlyRemoveRow(author, rows.first());
    await app.removeRow(author, rows.first());
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(rows.getByRole('button'), 'the next Remove').toBeFocused();
    await stored(app, [{ start: '2026-06-10', h: { h2: '1' } }]);
    // WHEN the author checks a habit too, THEN that row says You
    await day(author, 'Workout').click();
    await expect(rows, 'own row and Ada').toHaveText([/^You 1 habit 1 check just now Remove$/, /^Visitor \w{6} 1 habit 1 check just now Remove$/]);
});

test('a refused check is taken back, a refused start can be tried again, two tabs go on from each other', async ({ app }) => {
    // GIVEN one check saved, the page open in two tabs
    const page = await open(app), other = await app.tab(page);
    await doneToday(other, 0);
    await day(page, 'Read 20 pages').click();
    await saved(page);
    // WHEN the server refuses the next one, THEN the error stands in that habit and only the first check is left
    await app.refuse(page, CHECKS, { method: 'PUT', json: REFUSAL });
    await day(page, 'Workout').click();
    await expect(page.getByRole('listitem').filter({ hasText: 'Workout' }).locator('.err'), 'error under the days')
        .toHaveText('Your change was not saved. Saving is not available right now. Try again later.');
    await app.shot('375-light-error', page);
    await habit(page, 'Workout', 0, 0, 0);
    await doneToday(page, 1);
    // WHEN the saved checks cannot be read, THEN the first screen says so, without a number, until Try again brings them back
    await app.refuse(page, CHECKS, { method: 'GET', json: REFUSAL });
    await page.reload();
    await expect(button(page, 'Try again'), 'way out on the first screen').toBeInViewport({ ratio: 1 });
    await doneToday(page, '–');
    await button(page, 'Try again').click();
    await doneToday(page, 1);
    // WHEN the visitor checks a habit, turns to the other tab before that is saved and checks one there, THEN both tabs keep all
    const goes = await app.hold(page, CHECKS, { method: 'PUT', times: 1 });
    await day(page, 'Meditate 10 minutes').click();
    await turnTo(other);
    await day(other, 'Workout').click();
    await saved(other);
    goes();
    await saved(page);
    for (const tab of [page, other]) await doneToday(tab, 3);
    await stored(app, [{ start: '2026-06-10', h: { h1: '1', h2: '1', h4: '1' } }]);
    // WHEN there are too many changes at once, THEN the next check stays and is saved half a minute later
    const limit = { code: 'STATE_RATE_LIMITED', message: 'Too many changes at once.', retryAfterSeconds: 30 };
    await app.refuse(page, CHECKS, { method: 'PUT', status: 429, json: limit });
    await Promise.all([page.waitForResponse((response) => response.status() === 429), day(page, 'Lights out by 11 pm').click()]);
    await page.clock.runFor(30_000);
    await saved(page);
    await doneToday(page, 4);
    await stored(app, [{ start: '2026-06-10', h: { h1: '1', h2: '1', h4: '1', h5: '1' } }]);
    // WHEN the same visitor checks one habit and takes another back on a phone, this page in sight, THEN its next check keeps both
    const phone = await open(app);
    await day(phone, 'Drink 8 glasses of water').click();
    await day(phone, 'Workout').click();
    await stored(app, [{ start: '2026-06-10', h: { h2: '1', h3: '1', h4: '1', h5: '1' } }]);
    await day(page, 'Workout', 'Tuesday, June 9').click();
    await stored(app, [{ start: '2026-06-06', h: { h1: '8', h2: '01', h3: '01', h4: '01', h5: '01' } }]);
    await habit(page, 'Workout', 1, 1, 1);
    await habit(page, 'Drink 8 glasses of water', 1, 1, 1);
});

test('a copy that cannot save keeps the checks in this browser, until saving is back', async ({ app }) => {
    // GIVEN a habit checked on a visit whose first request failed
    const page = await open(app), note = page.locator('#note');
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await day(page, 'Workout').click();
    await saved(page);
    // WHEN the copy never saves, THEN it says so, keeps the next check in this browser and promises nothing else
    await app.withoutPageData(page);
    await day(page, 'Read 20 pages').click();
    await page.reload();
    await doneToday(page, 1);
    await expect(note, 'note').toHaveText('Your checks stay in this browser only.');
    await expect(page.getByText('What you enter is saved on BrewPage'), 'who can read it').toBeHidden();
    await stored(app, [{ start: '2026-06-10', h: { h1: '1' } }]);
    // WHEN saving fails for longer, THEN the note says until when the checks are kept here
    await page.unroute('**/_bp/state/v1');
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await expect(note, 'note')
        .toHaveText('Saving on BrewPage is not available right now. Reload the page or try again later. Until then your checks are kept in this browser. Checks you saved earlier are not lost.');
    // WHEN it is back in a new tab, THEN the check joins the saved one, and the first tab still shows it
    const other = await app.tab(page);
    await saved(other);
    await stored(app, [{ start: '2026-06-10', h: { h1: '1', h2: '1' } }]);
    await turnTo(page);
    await habit(page, 'Read 20 pages', 1, 1, 1);
});
