import { expect, matrix, test } from '../../tests/fixtures.js';

// One fixed Wednesday, so nothing here depends on when the test runs.
const NOW = '2026-06-10T10:00:00Z';
const TODAY = 'Wednesday, June 10, today';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const day = (page, habit, date) => button(page, `${habit}, ${date}`);
const checks = (app) => app.entries('checks').map((entry) => entry.value);
const stored = (app, all) => expect.poll(() => checks(app), 'stored checks').toEqual(all);

// Days stay disabled until saved checks are back, so "enabled" means the page is ready.
const ready = (page) => expect(day(page, 'Workout', TODAY), 'page is ready').toBeEnabled();

const saved = (page) => expect(page.locator('#status'), 'notice').toHaveText('Saved.');
const open = (app, options) => app.open({ now: NOW, ...options });
const turnTo = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

const doneToday = (page, count) => expect(page.locator('.sum'), 'done today').toHaveText(`${count} of 5 done today`);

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
        await ready(page);
        await expect(page.locator('#whead span'), 'days of the week view').toHaveText(['Thu4', 'Fri5', 'Sat6', 'Sun7', 'Mon8', 'Tue9', 'Wed10']);
        await doneToday(page, 0);
        await habit(page, 'Workout', 0, 0, 0);
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor checks one habit for yesterday and today and another for today
        await check(day(page, 'Workout', 'Tuesday, June 9'));
        await check(day(page, 'Workout', TODAY));
        await check(day(page, 'Read 20 pages', TODAY));

        // THEN the streaks grow, also after a reload
        await stored(app, [{ start: '2026-06-09', h: { h1: '3', h2: '2' } }]);
        await saved(page);
        await expect(page.locator('.fly'), 'marks over the numbers').toHaveCount(0);
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await ready(page);
        await doneToday(page, 2);
        await habit(page, 'Workout', 2, 2, 2);
    });
}

test('a streak waits for today, breaks after a missed day and counts across months', async ({ app }) => {
    // GIVEN three days in a row, a gap, then yesterday and today, all saved
    const page = await open(app, { width: 1280 });
    for (const date of ['Friday, June 5', 'Saturday, June 6', 'Sunday, June 7', 'Tuesday, June 9', TODAY]) await day(page, 'Workout', date).click();
    await habit(page, 'Workout', 5, 2, 3);
    await stored(app, [{ start: '2026-06-05', h: { h1: '73' } }]);
    // WHEN the page stays open past midnight, THEN its week moves on and the streak waits for the new day
    await page.clock.fastForward('24:00:00');
    await expect(page.locator('#whead span').last(), 'last day of the week').toHaveText('Thu11');
    await habit(page, 'Workout', 5, 2, 3);
    // WHEN that day passes without a check, THEN the streak is over and the best one stays
    await page.clock.fastForward('24:00:00');
    await expect(page.locator('#whead span').last(), 'last day of the week').toHaveText('Fri12');
    await habit(page, 'Workout', 4, 0, 3);
    // WHEN the visitor turns to the month, THEN it counts the days so far and no day ahead can be checked
    const facts = page.locator('.facts dd');
    await button(page, 'Month').click();
    await expect(facts, 'days done, streak, best').toHaveText(['5 of 12', '0', '3']);
    await expect(day(page, 'Workout', 'Saturday, June 13'), 'tomorrow').toBeDisabled();
    // WHEN they check the last day of May and the first four of June, THEN one run of eight spans both months
    for (const date of ['Monday, June 1', 'Tuesday, June 2', 'Wednesday, June 3', 'Thursday, June 4']) await day(page, 'Workout', date).click();
    await button(page, 'Previous month').click();
    await day(page, 'Workout', 'Sunday, May 31').click();
    await expect(facts, 'days done, streak, best').toHaveText(['1 of 31', '0', '8']);
    await stored(app, [{ start: '2026-05-28', h: { h1: '8f73' } }]);
    await page.getByLabel('Habit', { exact: true }).selectOption('Read 20 pages');
    await expect(facts, 'days done, streak, best').toHaveText(['0 of 31', '0', '0']);
    // WHEN the keyboard goes on to this month, the last one there is, THEN it stays beside the button that is now off
    await button(page, 'Next month').press('Enter');
    await expect(button(page, 'Next month'), 'way to the future').toBeDisabled();
    await expect(button(page, 'Previous month'), 'way back').toBeFocused();
    // WHEN the page stays open into July, THEN the way there opens
    await page.clock.fastForward(19 * 24 * 60 * 60 * 1000);
    await expect(button(page, 'Next month'), 'way to July').toBeEnabled();
});

test('two visitors track apart, one inside a frame; the author sees counts and removes one', async ({ app }) => {
    // GIVEN Ada did all five habits today and took one check back
    const phone = { width: 375, theme: 'light' };
    const ada = await open(app, { ...phone, visitor: 'ada' });
    for (const name of ['Workout', 'Read 20 pages', 'Drink 8 glasses of water', 'Meditate 10 minutes', 'Lights out by 11 pm']) await day(ada, name, TODAY).click();
    await doneToday(ada, 5);
    await day(ada, 'Workout', TODAY).click();
    await doneToday(ada, 4);
    const four = { start: '2026-06-10', h: { h2: '1', h3: '1', h4: '1', h5: '1' } };
    await stored(app, [four]);
    // WHEN Ben opens it inside a frame on another page, THEN nothing is checked and nothing of the author's is there
    const ben = (await open(app, { ...phone, visitor: 'ben', framed: true })).frameLocator('iframe');
    await ready(ben);
    await doneToday(ben, 0);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await app.shot('375-light-framed');
    await day(ben, 'Workout', TODAY).click();
    await habit(ben, 'Workout', 1, 1, 1);
    await stored(app, [four, { start: '2026-06-10', h: { h1: '1' } }]);
    // WHEN the author opens the page, THEN there is one line of counts per visitor, the newest first
    const author = await open(app, { ...phone, visitor: 'owner' }), rows = author.locator('#owner-list li');
    const both = [/^Visitor \w{6} · 1 habit · 1 check · just nowRemove$/, /^Visitor \w{6} · 4 habits · 4 checks · just nowRemove$/];
    await expect(rows, 'all trackers').toHaveText(both);
    await app.shot('375-light-author');
    // WHEN the author double-clicks Remove on Ben's row, THEN it only asks and 4 seconds later the question is gone
    const remove = rows.first().getByRole('button');
    await remove.dblclick();
    await expect(remove, 'the question').toHaveAccessibleName(/^Sure\? Remove the checks of Visitor \w{6}$/);
    await author.clock.fastForward(4000);
    await expect(rows, 'all trackers').toHaveText(both);
    // WHEN they press it and half a second later the question, THEN only Ben's checks are gone and the next Remove has the focus
    await remove.click();
    await author.clock.fastForward(500);
    await remove.click();
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(rows.getByRole('button'), 'the next Remove').toBeFocused();
    await stored(app, [four]);
});

test('a check the server refuses is named and taken back, a refused start can be tried again, two tabs go on from each other', async ({ app }) => {
    const page = await open(app, { width: 375 }), other = await page.context().newPage();
    await other.goto(page.url());
    await ready(other);
    await day(page, 'Read 20 pages', TODAY).click();
    await saved(page);
    // WHEN the server refuses the next one
    const refusal = { status: 503, code: 'STATE_UNAVAILABLE', message: 'Saving is not available right now.' };
    await page.route('**/_bp/state/v1/checks/*', (route) => route.fulfill({ status: 503, json: refusal }), { times: 1 });
    app.expectError(/status of 503/);
    await day(page, 'Workout', TODAY).click();
    // THEN the error stands in that habit and only the first check is left
    await expect(page.getByRole('listitem').filter({ hasText: 'Workout' }).locator('.err'), 'error under the days')
        .toHaveText('Your change was not saved. Saving is not available right now. Try again later.');
    await app.shot('375-light-error');
    await habit(page, 'Workout', 0, 0, 0);
    await doneToday(page, 1);
    await stored(app, [{ start: '2026-06-10', h: { h2: '1' } }]);
    // WHEN the saved checks cannot be read, THEN no number is told, Try again brings them back and the focus goes to the day above it
    await page.route('**/_bp/state/v1/checks/*', (route) => route.fulfill({ status: 503, json: refusal }), { times: 1 });
    await page.reload();
    await button(page, 'Try again').waitFor();
    await doneToday(page, '–');
    await button(page, 'Try again').click();
    await doneToday(page, 1);
    await expect(day(page, 'Lights out by 11 pm', TODAY), 'next step').toBeFocused();
    // WHEN the visitor checks a habit, turns to the other tab before that is saved and checks one there, THEN both tabs keep all
    const { promise: freed, resolve: save } = Promise.withResolvers();
    await page.route('**/_bp/state/v1/checks/*', (route) => freed.then(() => route.continue()), { times: 1 });
    await day(page, 'Meditate 10 minutes', TODAY).click();
    await turnTo(other);
    await day(other, 'Workout', TODAY).click();
    await saved(other);
    save();
    await saved(page);
    await doneToday(page, 3);
    await doneToday(other, 3);
    await expect(day(other, 'Workout', TODAY), 'the day just checked').toBeFocused();
    await stored(app, [{ start: '2026-06-10', h: { h1: '1', h2: '1', h4: '1' } }]);
    // WHEN there are too many changes at once, THEN the next check stays and is saved half a minute later
    const limit = { status: 429, code: 'STATE_RATE_LIMITED', message: 'Too many changes at once.', retryAfterSeconds: 30 };
    await page.route('**/_bp/state/v1/checks/*', (route) => route.fulfill({ status: 429, json: limit }), { times: 1 });
    app.expectError(/status of 429/);
    await Promise.all([page.waitForResponse((response) => response.status() === 429), day(page, 'Lights out by 11 pm', TODAY).click()]);
    await page.clock.runFor(30_000);
    await saved(page);
    await doneToday(page, 4);
    await stored(app, [{ start: '2026-06-10', h: { h1: '1', h2: '1', h4: '1', h5: '1' } }]);
});

test('a copy without Page data keeps the checks in this browser, until saving is back', async ({ app }) => {
    // GIVEN a habit checked with saving, another one without
    const page = await open(app, { width: 375 }), one = { start: '2026-06-10', h: { h1: '1' } };
    await day(page, 'Workout', TODAY).click();
    await saved(page);
    await app.withoutPageData(page);
    await day(page, 'Read 20 pages', TODAY).click();
    await page.reload();
    await doneToday(page, 1);
    await expect(page.locator('#note'), 'note').toHaveText('Your checks stay in this browser only.');
    await expect(page.getByText('What you enter is saved on BrewPage'), 'who can read it').toBeHidden();
    await stored(app, [one]);
    // WHEN saving fails twice, THEN the note says until when the checks are kept here
    let failures = 3;
    app.expectError(/status of 503/);
    await page.unroute('**/_bp/state/v1');
    await page.context().route('**/_bp/state/v1', (route) => (failures-- > 0 ? route.fulfill({ status: 503 }) : route.fallback()));
    await page.reload();
    await expect(page.locator('#note'), 'note').toHaveText('Saving on BrewPage is not available right now. Reload the page or try again later. Until then your checks are kept in this browser.');
    // WHEN it fails once and is back in a new tab, THEN the check joins the saved one, and the first tab still shows it
    const other = await page.context().newPage();
    await other.goto(page.url());
    await saved(other);
    await stored(app, [{ ...one, h: { h1: '1', h2: '1' } }]);
    await turnTo(page);
    await habit(page, 'Read 20 pages', 1, 1, 1);
});
