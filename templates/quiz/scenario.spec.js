import { expect, matrix, test } from '../../tests/fixtures.js';

const PHONE = { width: 375 };
const SAVE = '**/_bp/state/v1/answers/me';
const QUESTIONS = [
    'Which planet is closest to the Sun?', 'Which planet is the largest?', 'How many planets are in the Solar System?',
    'Which planet is called the Red Planet?', 'What is at the center of the Solar System?',
];
const RIGHT = ['Mercury', 'Jupiter', '8', 'Mars', 'The Sun'];
// Two mistakes: the largest planet and the number of planets.
const PICKS = ['Mercury', 'Saturn', '9', 'Mars', 'The Sun'];
const VERDICTS = ['Correct.', 'Not quite: the answer is Jupiter.', 'Not quite: the answer is 8.', 'Correct.', 'Correct.'];
const ALL_CORRECT = Array(5).fill('Correct.'), UNSENT = 'Send again to check it.';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const option = (page, question, name) => page.getByRole('group', { name: question }).getByRole('radio', { name, exact: true });
const nameField = (page) => page.getByLabel('Your first name or nickname');
const sent = (app) => app.entries('answers').map((entry) => entry.value);
const entry = (name, [q1, q2, q3, q4, q5], score) => ({ name, q1, q2, q3, q4, q5, score });

// Send stays disabled until earlier answers can be read, so "enabled" means the page is ready.
async function ready(page, took, name = 'Send') {
    await expect(button(page, name), 'page is ready').toBeEnabled();
    await expect(page.locator('#took'), 'how many took it').toHaveText(took);
}

// The score and the line under each question.
async function results(page, says, verdicts) {
    await expect(page.locator('#result'), 'score').toHaveText(says);
    await expect(page.locator('#questions .res'), 'verdicts').toHaveText(verdicts);
}

// Without a name on a copy that saves nothing.
async function send(page, name, picks) {
    if (name) await nameField(page).fill(name);
    for (const [i, pick] of picks.entries()) await option(page, QUESTIONS[i], pick).check();
    await button(page, 'Send').click();
}

const byTouch = (page) => send(page, 'Ada', PICKS);
// Tab goes to the next question, Space picks its first option, each arrow the next one.
const byKeyboard = async (page) => {
    await nameField(page).focus();
    await page.keyboard.type('Ada');
    const keys = [0, 0, 2, 0, 1].flatMap((steps) => ['Tab', 'Space', ...Array(steps).fill('ArrowDown')]);
    for (const key of [...keys, 'Enter']) await page.keyboard.press(key);
};

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: answers are scored and kept after a reload`, async ({ app }) => {
        // GIVEN a quiz nobody has taken
        const page = await app.open({ width, theme });
        await ready(page, 'Be the first to take it');
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor answers with two mistakes and sends, THEN the score comes into sight with the right answers, also after a reload
        await act(page);
        await results(page, 'Saved! You got 3 of 5.', VERDICTS);
        await expect(page.locator('#result'), 'score in sight').toBeInViewport({ ratio: 1 });
        await expect(page.locator('#took'), 'how many took it').toHaveText('1 person took this quiz');
        await app.shot(`${width}-${theme}-done`);
        expect(sent(app), 'stored answers').toEqual([entry('Ada', PICKS, 3)]);
        await page.reload();
        await results(page, 'Saved. You got 3 of 5.', VERDICTS);
        await expect(nameField(page), 'name').toHaveValue('Ada');

        // WHEN the visitor picks another answer then, THEN the line above the questions keeps its height and nothing jumps
        const height = () => page.locator('#result').evaluate((line) => line.offsetHeight), before = await height();
        await option(page, QUESTIONS[1], 'Jupiter').check();
        await expect(page.locator('#result'), 'score').toHaveText('Last score: 3 of 5. Send again.');
        expect(await height(), 'height of the score').toBe(before);
    });
}

test('a second visitor sees only a count, the author sees every score and removes one', async ({ app }) => {
    // GIVEN Ada got three of five
    const ada = await app.visitor('ada', PHONE);
    await send(ada, 'Ada', PICKS);
    await results(ada, 'Saved! You got 3 of 5.', VERDICTS);
    await expect.poll(async () => Math.round((await ada.locator('#result').boundingBox()).y), "top of the score, below BrewPage's own line at 8 to 54 px").toBeCloseTo(72, -1);

    // WHEN Ben opens the quiz, THEN he sees that one person took it, and nothing of her answers or the author's view
    const ben = await app.visitor('ben', PHONE);
    await ready(ben, '1 person took this quiz');
    await expect(ben.getByRole('radio', { checked: true }), 'answers of somebody else').toHaveCount(0);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await send(ben, '\u039d\u03af\u03ba\u03bf\u03c2', RIGHT);
    await expect(ben.locator('#took'), 'how many took it').toHaveText('2 people took this quiz');

    // WHEN the author opens the page, THEN names and scores are listed, the newest first
    const author = await app.owner({ ...PHONE, now: Date.now() }), rows = author.locator('#owner-list li');
    await expect(rows, 'all results').toHaveText([/^\u039d\u03af\u03ba\u03bf\u03c2 5 of 5.+Remove$/, /^Ada 3 of 5.+Remove$/]);
    await app.shot('375-light-author');

    // WHEN he removes Ben's result, after a slip and a lost connection, THEN only that one is gone and Ben can start again
    await app.nearlyRemoveRow(author, rows.first());
    await app.removeRow(author, rows.first());
    await expect(rows, 'results left').toHaveText([/^Ada 3 of 5/]);
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await ben.reload();
    await ready(ben, '1 person took this quiz');
    await expect(ben.locator('#progress'), 'progress').toHaveText('0 of 5 answered');

    // WHEN Ada corrects a mistake, THEN her row follows by itself though the count stays, and the focus stays on its Remove
    await option(ada, QUESTIONS[1], 'Jupiter').check();
    await button(ada, 'Send again').click();
    await results(ada, 'Saved! You got 4 of 5.', VERDICTS.with(1, 'Correct.'));
    await author.clock.fastForward('00:30');
    await expect(rows, 'all results').toHaveText([/^Ada 4 of 5/]);
    await expect(rows.getByRole('button'), 'Remove of the same result').toBeFocused();
});

test('an open question, a refused send, a reload or another tab loses no answer', async ({ app }) => {
    // WHEN the last question is still open, THEN the browser leads the visitor to it
    const page = await app.open(PHONE), error = page.locator('.err');
    await send(page, 'Ada', PICKS.slice(0, 4));
    await expect(option(page, QUESTIONS[4], 'Earth'), 'the open question').toBeFocused();

    // WHEN the page is opened again before the send, THEN the name and all answers are still there
    await option(page, QUESTIONS[4], 'The Sun').check();
    await page.reload();
    await ready(page, 'Be the first to take it');
    await expect(page.locator('#progress'), 'progress').toHaveText('5 of 5 answered');
    await expect(nameField(page), 'name').toHaveValue('Ada');

    // WHEN the server refuses, THEN the page says why and shows no score
    const message = 'Too many changes. Try again in a minute.';
    await app.refuse(page, SAVE, { method: 'PUT', status: 400, json: { message } });
    await button(page, 'Send').click();
    await expect(error, 'error under Send').toHaveText(message);
    await app.shot('375-light-error');
    await expect(page.locator('#result'), 'score').toBeHidden();
    expect(sent(app), 'stored answers').toEqual([]);

    // WHEN an answer is corrected and the page reloaded before the send is answered, THEN the page says which answer is not sent yet
    await app.hold(page, SAVE, { method: 'PUT', answer: true });
    await button(page, 'Send').click();
    await expect.poll(() => sent(app), 'stored answers').toEqual([entry('Ada', PICKS, 3)]);
    await option(page, QUESTIONS[2], '8').check();
    await page.reload();
    await results(page, 'Last score: 3 of 5. Send again.', VERDICTS.with(2, UNSENT));
    await page.unroute(SAVE);

    // WHEN another tab, opened before, corrects another answer, THEN both corrections are kept
    const other = await app.tab(page);
    await ready(other, '1 person took this quiz', 'Send again');
    await button(page, 'Send again').click();
    await results(page, 'Saved! You got 4 of 5.', VERDICTS.with(2, 'Correct.'));
    await option(other, QUESTIONS[1], 'Jupiter').check();
    await button(other, 'Send again').click();
    await results(other, 'Saved! You got 5 of 5.', ALL_CORRECT);
    expect(sent(app), 'stored answers').toEqual([entry('Ada', RIGHT, 5)]);
});

test('works inside a frame on another page; a copy that cannot save still gives the score and says that nothing is kept', async ({ app }) => {
    const quiz = (await app.open({ ...PHONE, framed: true })).frameLocator('iframe');
    await ready(quiz, 'Be the first to take it');
    await app.shot('375-light-framed');
    await send(quiz, 'Ada', RIGHT);
    await results(quiz, 'Saved! You got 5 of 5.', ALL_CORRECT);

    // WHEN saving fails once, THEN the page works; for longer, it says when to come back; on a copy that never saves, only that
    const page = await app.visitor('ben', PHONE), note = page.locator('#note');
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await ready(page, '1 person took this quiz');
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await expect(note, 'short failure').toHaveText('Saving is not available right now. Reload the page or try again later. You still get your score.');
    await app.withoutPageData(page);
    await expect(note, 'no saving at all').toHaveText('This copy does not collect answers. You still get your score.');

    // WHEN the visitor answers there, THEN the score is shown, also after a reload, and nothing promises to keep it
    await send(page, null, PICKS);
    await results(page, 'You got 3 of 5.', VERDICTS);
    await page.reload();
    await results(page, 'You got 3 of 5.', VERDICTS);
    await expect(page.locator('#keep, #privacy, #took').filter({ visible: true }), 'words about saving').toHaveCount(0);
});
