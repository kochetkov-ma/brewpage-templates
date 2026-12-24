import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const option = (page, question, name) => page.getByRole('group', { name: question }).getByRole('radio', { name, exact: true });
const SAVE = '**/_bp/state/v1/answers/me';
const sent = (app) => app.entries('answers').map((entry) => entry.value);
// Send stays disabled until earlier answers can be read, so "enabled" means the page is ready.
const ready = (page, name = 'Send') => expect(button(page, name), 'page is ready').toBeEnabled();

const QUESTIONS = [
    'Which planet is closest to the Sun?', 'Which planet is the largest?', 'How many planets are in the Solar System?',
    'Which planet is called the Red Planet?', 'What is at the center of the Solar System?',
];
const RIGHT = ['Mercury', 'Jupiter', '8', 'Mars', 'The Sun'];
// Two mistakes: the largest planet and the number of planets.
const PICKS = ['Mercury', 'Saturn', '9', 'Mars', 'The Sun'];
const VERDICTS = ['Correct.', 'Not quite: the answer is Jupiter.', 'Not quite: the answer is 8.', 'Correct.', 'Correct.'];
// The score line once something differs from what was sent.
const LAST = 'Last score: 3 of 5. Send again.';
const entry = (name, [q1, q2, q3, q4, q5], score) => ({ name, q1, q2, q3, q4, q5, score });

// The score and the line under each question.
async function results(page, says, verdicts) {
    await expect(page.locator('#result'), 'score').toHaveText(says);
    await expect(page.locator('#questions .res'), 'verdicts').toHaveText(verdicts);
}

// Without a name on a copy that saves nothing.
async function send(page, name, picks) {
    if (name) await page.getByLabel('Your first name or nickname').fill(name);
    for (const [i, pick] of picks.entries()) await option(page, QUESTIONS[i], pick).check();
    await button(page, 'Send').click();
}

// Remove asks first: the second press counts half a second later.
async function removeRow(page, row) {
    await row.getByRole('button', { name: 'Remove' }).click();
    await page.clock.fastForward(500);
    await row.getByRole('button', { name: 'Sure?' }).click();
}

const byTouch = (page) => send(page, 'Ada', PICKS);
// Tab goes to the next question, Space picks its first option, each arrow the next one.
const byKeyboard = async (page) => {
    await page.getByLabel('Your first name or nickname').focus();
    await page.keyboard.type('Ada');
    const keys = [0, 0, 2, 0, 1].flatMap((steps) => ['Tab', 'Space', ...Array(steps).fill('ArrowDown')]);
    for (const key of [...keys, 'Enter']) await page.keyboard.press(key);
};

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: answers are scored, kept after a reload and can be corrected`, async ({ app }) => {
        // GIVEN a quiz nobody has taken
        const page = await app.open({ width, theme });
        await ready(page);
        await expect(page.locator('#took'), 'how many took it').toHaveText('Be the first to take it');
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor answers with two mistakes and sends
        await act(page);

        // THEN the score comes into sight with the right answers, also after a reload
        await results(page, 'Saved! You got 3 of 5.', VERDICTS);
        await expect(page.locator('#result'), 'score in sight').toBeInViewport({ ratio: 1 });
        // A press elsewhere ends the grey press mark on the button.
        await page.locator('#result').click();
        await expect(page.locator('#took'), 'how many took it').toHaveText('1 person took this quiz');
        await app.shot(`${width}-${theme}-done`);
        expect(sent(app), 'stored answers').toEqual([entry('Ada', PICKS, 3)]);
        await page.reload();
        await results(page, 'Your answers are saved. You got 3 of 5.', VERDICTS);
        await expect(page.getByLabel('Your first name or nickname'), 'name').toHaveValue('Ada');

        // WHEN one mistake is corrected, THEN its verdict waits for the next send, which replaces the first one
        const second = await page.context().newPage();
        await second.goto(page.url());
        await ready(second, 'Send again');
        await expect(second.locator('#result'), 'score on opening the page').toBeInViewport({ ratio: 1 });
        await option(page, QUESTIONS[1], 'Jupiter').check();
        await expect(page.locator('#result'), 'score').toHaveText(LAST);
        await expect(page.locator('#questions .res'), 'verdicts').toHaveText(['Correct.', 'Send again to check it.', VERDICTS[2], 'Correct.', 'Correct.']);
        await button(page, 'Send again').click();
        await results(page, 'Saved! You got 4 of 5.', ['Correct.', 'Correct.', VERDICTS[2], 'Correct.', 'Correct.']);

        // WHEN the other one is corrected in a tab opened before that, THEN the first correction stays
        await option(second, QUESTIONS[2], '8').check();
        await button(second, 'Send again').click();
        await results(second, 'Saved! You got 5 of 5.', Array(5).fill('Correct.'));
        expect(sent(app), 'stored answers').toEqual([entry('Ada', RIGHT, 5)]);
    });
}

test('a second visitor sees only a count, the author sees every score and removes one', async ({ app }) => {
    // GIVEN Ada got three of five
    const phone = { width: 375, theme: 'light' };
    const ada = await app.visitor('ada', phone);
    await ready(ada);
    await send(ada, 'Ada', PICKS);
    await results(ada, 'Saved! You got 3 of 5.', VERDICTS);

    // WHEN Ben opens the quiz, THEN he sees that one person took it, and nothing of her answers or the author's view
    const ben = await app.visitor('ben', phone);
    await ready(ben);
    await expect(ben.locator('#took'), 'how many took it').toHaveText('1 person took this quiz');
    await expect(ben.getByRole('radio', { checked: true }), 'answers of somebody else').toHaveCount(0);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await send(ben, '\u039d\u03af\u03ba\u03bf\u03c2', RIGHT);
    await expect(ben.locator('#took'), 'how many took it').toHaveText('2 people took this quiz');

    // WHEN the author opens the page, THEN names and scores are listed, the newest first
    const author = await app.owner({ ...phone, now: new Date() });
    const rows = author.locator('#owner-list li');
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(rows, 'all results').toHaveText([/^\u039d\u03af\u03ba\u03bf\u03c2 5 of 5.+Remove$/, /^Ada 3 of 5.+Remove$/]);
    await app.shot('375-light-author');

    // WHEN the author presses Remove in the first row twice, quickly, THEN it only asks, and the question goes away again
    const top = rows.first().getByRole('button');
    await top.dblclick();
    await expect(top, 'question after a double press').toHaveText('Sure?');
    await author.clock.fastForward(4_000);
    await expect(top, 'button after 4 seconds').toHaveText('Remove');
    expect(sent(app).length, 'stored results').toBe(2);

    // WHEN he confirms without a connection, THEN the reason stands in the row that was pressed
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.context().setOffline(true);
    await removeRow(author, rows.first());
    await expect(rows.first().getByText("Couldn't reach BrewPage. Check your connection and try again."), 'reason in the row').toBeInViewport({ ratio: 1 });
    await author.context().setOffline(false);

    // WHEN he confirms half a second after the first press, THEN only that result is gone and its visitor can start again
    await removeRow(author, rows.first());
    await expect(rows, 'all results').toHaveText([/^Ada 3 of 5/]);
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(top, 'the next Remove').toBeFocused();
    expect(sent(app), 'stored answers').toEqual([entry('Ada', PICKS, 3)]);
    await ben.reload();
    await ready(ben);
    await expect(ben.locator('#progress'), 'progress').toHaveText('0 of 5 answered');

    // WHEN Ada corrects a mistake, THEN her row follows by itself though the count stays, and the focus stays on its Remove
    await option(ada, QUESTIONS[1], 'Jupiter').check();
    await button(ada, 'Send again').click();
    await expect(ada.locator('#result'), 'score').toHaveText('Saved! You got 4 of 5.');
    await author.clock.fastForward('00:30');
    await expect(rows, 'all results').toHaveText([/^Ada 4 of 5/]);
    await expect(top, 'Remove of the same result').toBeFocused();

    // WHEN the author removes a result of their own, THEN the quiz is open again
    await send(author, 'Grace', PICKS);
    await expect(rows, 'all results').toHaveText([/^Grace 3 of 5/, /^Ada 4 of 5/]);
    await author.clock.fastForward(500);
    await removeRow(author, rows.first());
    await ready(author);
    await expect(author.locator('#result'), 'score').toBeHidden();
});

test('a full name field says so; an open question, a reload or a refused send loses nothing', async ({ app }) => {
    const page = await app.open({ width: 375 });
    const error = page.locator('.err');
    await ready(page);
    await page.getByLabel('Your first name or nickname').fill('a'.repeat(40));
    await expect(error, 'limit').toHaveText('This field is full: 40 characters fit.');
    await expect(error, 'gap below the field').toHaveCSS('margin-top', '12px');

    // WHEN the last question is still open, THEN the browser leads the visitor to it
    await send(page, 'Ada', PICKS.slice(0, 4));
    await expect(option(page, QUESTIONS[4], 'Earth'), 'the open question').toBeFocused();

    // WHEN the page is opened again before the send, THEN the name and all answers are still there
    await option(page, QUESTIONS[4], 'The Sun').check();
    await page.reload();
    await ready(page);
    await expect(page.locator('#progress'), 'progress').toHaveText('5 of 5 answered');
    await expect(page.getByLabel('Your first name or nickname'), 'name').toHaveValue('Ada');
    // WHEN all is answered but the server refuses, THEN the page says why, shows no score and keeps every answer
    const says = 'Too many changes. Try again in a minute.';
    await page.route(SAVE, (route) => route.fulfill({ status: 400, json: { status: 400, message: says } }), { times: 1 });
    app.expectError(/status of 400/);
    await button(page, 'Send').click();
    await expect(error, 'error under Send').toHaveText(says);
    await expect(button(page, 'Send'), 'where the keyboard goes on').toBeFocused();
    await app.shot('375-light-error');
    await expect(page.locator('#result'), 'score').toBeHidden();
    expect(sent(app), 'stored answers').toEqual([]);
    // WHEN another answer is picked and the page reloaded before the answer to Send comes, and another tab corrects one more
    await page.route(SAVE, (route) => route.fetch().then(() => {}), { times: 1 });
    await button(page, 'Send').click();
    await expect.poll(() => sent(app), 'stored answers').toEqual([entry('Ada', PICKS, 3)]);
    await option(page, QUESTIONS[2], '8').check();
    await page.reload();
    await results(page, LAST, VERDICTS.with(2, 'Send again to check it.'));
    const second = await page.context().newPage();
    await second.goto(page.url());
    await ready(second, 'Send again');
    await option(second, QUESTIONS[1], 'Jupiter').check();
    await button(second, 'Send again').click();
    await expect(second.locator('#result'), 'score').toHaveText('Saved! You got 4 of 5.');
    // THEN only the answer that was not sent waits here, and no old one comes back
    await page.reload();
    await results(page, LAST.replace('3', '4'), ['Correct.', 'Correct.', 'Send again to check it.', 'Correct.', 'Correct.']);
    await button(page, 'Send again').click();
    await results(page, 'Saved! You got 5 of 5.', Array(5).fill('Correct.'));
});

test('works inside a frame on another page; a copy without saving still gives the score and says that nothing is kept', async ({ app }) => {
    const framed = await app.open({ width: 375, framed: true });
    const quiz = framed.frameLocator('iframe');
    await ready(quiz);
    await app.shot('375-light-framed');
    await send(quiz, 'Ada', RIGHT);
    await results(quiz, 'Saved! You got 5 of 5.', Array(5).fill('Correct.'));
    expect(sent(app), 'stored answers').toEqual([entry('Ada', RIGHT, 5)]);

    const page = await app.visitor('ben', { width: 375 });
    await ready(page);
    const fails = (times) => page.route('**/_bp/state/v1', (route) => (times-- > 0 ? route.fulfill({ status: 503 }) : route.fallback())).then(() => page.reload());
    app.expectError(/status of 503/);
    await fails(1);
    await expect(page.locator('#took'), 'saving works at the second try').toHaveText('1 person took this quiz');
    await fails(2);
    await expect(page.locator('#note'), 'short failure').toHaveText('Saving is not available right now. Reload the page or try again later. You still get your score.');
    await app.withoutPageData(page);
    await expect(page.locator('#note'), 'no saving at all').toHaveText('This copy does not collect answers. You still get your score.');
    await send(page, null, PICKS);
    await results(page, 'You got 3 of 5.', VERDICTS);
    await page.reload();
    await results(page, 'You got 3 of 5.', VERDICTS);
    await expect(page.locator('#keep, #privacy, #took').filter({ visible: true }), 'words about saving').toHaveCount(0);
});
