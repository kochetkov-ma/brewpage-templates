import { covered, expect, matrix, test } from '../../tests/fixtures.js';

const PHONE = { width: 375 };
const OWN = '**/_bp/state/v1/feedback/me';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const star = (page, label) => page.getByLabel(label);
const pick = (page, label) => page.locator('label').filter({ hasText: label }).click();
const comment = (page) => page.getByLabel('Comment (optional)');
const feedback = (app) => app.entries('feedback').map((entry) => entry.value);

// The average, how many ratings it comes from, how many gave 5, 4, 3, 2, 1 stars, and the row marked as the visitor's own.
async function results(page, average, from, [five, four, three, two, one], own) {
    await expect(page.locator('#avg, #count'), 'average and number of ratings').toHaveText([average, from]);
    const bars = [`5★${five}`, `4★${four}`, `3★${three}`, `2★${two}`, `1★${one}`];
    await expect(page.locator('#bars li'), 'ratings per star').toHaveText(bars);
    await expect(page.locator('#bars li.mine > span:first-child'), 'own rating').toHaveText(own);
}

// Send stays disabled until the page can save, so "enabled" means the page is ready.
const ready = (page) => expect(button(page, 'Send feedback'), 'page is ready').toBeEnabled();

async function rate(page, label, text, save = 'Send feedback') {
    await pick(page, label);
    await comment(page).fill(text);
    await button(page, save).click();
}

// One line under the button says whether the form holds what is saved.
const line = (page, says) => expect(page.locator('#done, #hint, #unsaved').filter({ visible: true }), 'line under the button').toHaveText(says);
const unsaved = (page) => line(page, 'Your change is not saved yet: press Update my feedback.');
async function saved(page, stars) {
    await line(page, `Saved: ${stars}. Change it above and press Update my feedback.`);
    await expect(button(page, 'Update my feedback'), 'can be changed').toBeEnabled();
}

const byTouch = async (page) => {
    await star(page, '4 stars, very good').tap();
    await comment(page).fill('More breaks, please.');
    await button(page, 'Send feedback').tap();
};
const byKeyboard = async (page) => {
    for (const key of ['Tab', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'Tab']) await page.keyboard.press(key);
    await page.keyboard.type('More breaks, please.');
    for (const key of ['Tab', 'Enter']) await page.keyboard.press(key);
};

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: a rating with a comment is saved and stays after a reload`, async ({ app }) => {
        // GIVEN a workshop nobody has rated
        const page = await app.open({ width, theme });
        await ready(page);
        await results(page, '–', 'No ratings yet.', [0, 0, 0, 0, 0], []);
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor picks four stars, writes a comment and sends both
        await act(page);

        // THEN the page confirms them and the average counts them, also after a reload
        await expect(page.locator('#status'), 'notice').toHaveText('Thanks! Your feedback is saved.');
        await saved(page, '4 stars');
        await expect(button(page, 'Update my feedback'), 'where the keyboard goes on').toBeFocused();
        await expect(page.locator('#word'), 'rating in words').toHaveText('Very good');
        await results(page, '4.0', 'from 1 rating', [0, 1, 0, 0, 0], ['4★']);
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await saved(page, '4 stars');
        await results(page, '4.0', 'from 1 rating', [0, 1, 0, 0, 0], ['4★']);
        await expect(star(page, '4 stars, very good'), 'saved rating').toBeChecked();
        await expect(comment(page), 'saved comment').toHaveValue('More breaks, please.');
        expect(feedback(app), 'stored feedback').toEqual([{ rating: '4', text: 'More breaks, please.' }]);
    });
}

test('two visitors rate, one changes the rating; the author reads all feedback and removes one', async ({ app }) => {
    // GIVEN an author without feedback, and Ada, who gave five stars and wrote a comment
    const author = await app.owner({ ...PHONE, now: Date.now() }), rows = author.locator('#owner-list li');
    await expect(author.locator('#owner-status'), 'empty list').toHaveText('No feedback yet.');
    const ada = await app.visitor('ada', PHONE);
    await rate(ada, '5 stars, excellent', 'Loved it');
    await saved(ada, '5 stars');

    // WHEN Ben opens the page inside a frame, THEN he sees the average, but no comment and nothing of the author's
    const ben = (await app.visitor('ben', { ...PHONE, framed: true })).frameLocator('iframe');
    await ready(ben);
    await app.shot('375-light-framed');
    await results(ben, '5.0', 'from 1 rating', [1, 0, 0, 0, 0], []);
    await expect(ben.getByText('Loved it'), "Ada's comment").toHaveCount(0);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN he gives one star without a comment and then changes it to four, THEN his one rating moves
    await rate(ben, '1 star, poor', '');
    await saved(ben, '1 star');
    await results(ben, '3.0', 'from 2 ratings', [1, 0, 0, 0, 1], ['1★']);
    await rate(ben, '4 stars, very good', '', 'Update my feedback');
    await saved(ben, '4 stars');
    await results(ben, '4.5', 'from 2 ratings', [1, 1, 0, 0, 0], ['4★']);
    const loved = { rating: '5', text: 'Loved it' };
    expect(feedback(app), 'stored feedback').toEqual([loved, { rating: '4', text: '' }]);

    // THEN the author's open page follows by itself: every rating with its comment, the last changed first
    await author.clock.fastForward(7_000);
    await expect(rows, 'all feedback').toHaveText([/^★★★★☆\(no comment\)visitor \w{6} · .+Remove$/, /^★★★★★Loved itvisitor \w{6} · .+Remove$/]);
    await app.shot('375-light-author', author);

    // WHEN the author removes Ben's feedback, after a slip and a lost connection, THEN exactly that one goes
    await app.nearlyRemoveRow(author, rows.first());
    await app.removeRow(author, rows.first());
    await expect(author.locator('#status', { hasText: /^Removed\.$/ }), 'notice').toBeInViewport({ ratio: 1 });
    await expect(rows, 'feedback left').toHaveText([/^★★★★★Loved it/]);
    await results(author, '5.0', 'from 1 rating', [1, 0, 0, 0, 0], []);
    expect(feedback(app), 'stored feedback').toEqual([loved]);

    // WHEN Ada changes only her comment, THEN the author reads the new one and the focus stays on her Remove
    await comment(ada).fill('Loved it all');
    await button(ada, 'Update my feedback').click();
    await saved(ada, '5 stars');
    await author.clock.fastForward(7_000);
    await expect(rows, 'all feedback').toHaveText([/^★★★★★Loved it all/]);
    await expect(rows.getByRole('button'), 'Remove of the same feedback').toBeFocused();

    // WHEN three have rated and Ada takes one star away, THEN what floats over the average is the step between the numbers shown
    await button(ben, 'Update my feedback').click();
    await rate(author, '5 stars, excellent', '');
    await saved(author, '5 stars');
    await ada.reload();
    await results(ada, '4.7', 'from 3 ratings', [2, 1, 0, 0, 0], ['5★']);
    await ada.addStyleTag({ content: '.fly { animation-play-state: paused !important; }' }); // The marks stay to be read.
    await rate(ada, '4 stars, very good', 'Loved it all', 'Update my feedback');
    await results(ada, '4.3', 'from 3 ratings', [1, 2, 0, 0, 0], ['4★']);
    await expect(ada.locator('#avg .fly'), 'mark over the average').toHaveAttribute('data-t', '−0.4');
});

test('what is typed or picked is never lost; two tabs follow each other', async ({ app }) => {
    // WHEN the server refuses, THEN the page says why, and stars and comment are still there, also after a reload
    const page = await app.open(PHONE), error = page.locator('.err');
    await app.refuse(page, OWN, { method: 'PUT', json: { message: 'The server is busy.' } });
    await rate(page, '4 stars, very good', 'Nice');
    await expect(error, 'error under the button').toHaveText('The server is busy.');
    await page.reload();
    await expect(star(page, '4 stars, very good'), 'stars not sent yet').toBeChecked();
    await expect(comment(page), 'comment not sent yet').toHaveValue('Nice');

    // WHEN she writes on while it is being saved, THEN the longer comment and the focus stay and nobody calls it saved
    const answered = await app.hold(page, OWN, { method: 'PUT', times: 1, answer: true });
    await button(page, 'Send feedback').click();
    await comment(page).fill('Nice rooms');
    answered();
    await unsaved(page);
    await expect(page.locator('textarea:focus'), 'comment after the save').toHaveValue('Nice rooms');

    // WHEN she takes it back, THEN the page calls it saved again
    await comment(page).fill('Nice');
    await saved(page, '4 stars');

    // WHEN nothing can be read after a reload, THEN no number is claimed, and Send still keeps the comment she leaves alone
    const all = '**/_bp/state/v1/feedback/**';
    await app.refuse(page, all, { times: Infinity, json: { message: 'The server is busy.' } });
    await page.reload();
    await expect(error, 'error under the button').toHaveText('The server is busy.');
    await results(page, '–', '', ['', '', '', '', ''], []);
    await page.unroute(all);
    await pick(page, '2 stars, fair');
    await button(page, 'Send feedback').click();
    await saved(page, '2 stars');
    expect(feedback(app), 'stored feedback').toEqual([{ rating: '2', text: 'Nice' }]);

    // WHEN she picks stars here and changes the comment in another tab, THEN the comment comes here beside the picked stars, and Update saves both
    const other = await app.tab(page);
    await saved(other, '2 stars');
    await pick(page, '5 stars, excellent');
    await comment(other).fill('Nice, more breaks');
    await button(other, 'Update my feedback').click();
    await expect(comment(page), 'comment from the other tab').toHaveValue('Nice, more breaks');
    await unsaved(page);
    await button(page, 'Update my feedback').click();
    await saved(page, '5 stars');
    expect(feedback(app), 'stored feedback').toEqual([{ rating: '5', text: 'Nice, more breaks' }]);

    // WHEN the answer to a save in the other tab comes only after a newer save here, THEN that tab shows the newer one
    const older = await app.hold(other, OWN, { method: 'PUT', times: 1, answer: true });
    await comment(other).fill('Old');
    await button(other, 'Update my feedback').click();
    await expect.poll(() => feedback(app)[0].text, 'saved first').toBe('Old');
    await comment(page).fill('New');
    await button(page, 'Update my feedback').click();
    await saved(page, '5 stars');
    older();
    await expect(comment(other), 'comment saved last').toHaveValue('New');
    await saved(other, '5 stars');
});

test('Send without a star asks for one and keeps the comment; a copy that cannot save says so', async ({ app }) => {
    const page = await app.open(PHONE), error = page.locator('.err'), note = page.locator('#note');
    await comment(page).fill('No stars yet');
    await button(page, 'Send feedback').click();
    await expect(error, 'error under the stars').toHaveText('Pick from 1 to 5 stars first.');
    await expect(star(page, '1 star, poor'), 'where to go on').toBeFocused();
    await app.shot('375-light-error');
    await pick(page, '3 stars, good');
    await expect(error, 'error after a pick').toBeHidden();
    await expect(comment(page), 'comment').toHaveValue('No stars yet');
    expect(feedback(app), 'stored feedback').toEqual([]);

    // WHEN saving fails once, THEN the page works; for longer, it says when to come back; on a copy that never saves, only that
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await ready(page);
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await expect(note, 'short failure').toHaveText('Feedback is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await expect(note, 'no saving at all').toHaveText('This copy does not collect feedback.');
    await expect(page.locator('.lead, #fb, #result, #privacy').filter({ visible: true }), 'intro, form, results and words about saving').toHaveCount(0);
});

for (const width of [960, 1280]) {
    test(`${width} px: the notice of a refused form covers no question`, async ({ app }) => {
        const page = await app.open({ width, reducedMotion: true });
        await ready(page);
        await button(page, 'Send feedback').click();
        await expect(page.locator('#status.show'), 'notice').toHaveText('Pick from 1 to 5 stars first.');
        expect(await covered(page, 'legend, label'), 'covered questions').toEqual([]);
    });
}
