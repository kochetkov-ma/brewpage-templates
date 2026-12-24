import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const star = (page, label) => page.getByLabel(label);
const pick = (page, label) => page.locator('label').filter({ hasText: label }).click();
const comment = (page) => page.getByLabel('Comment (optional)');
const OFFLINE = "Couldn't reach BrewPage. Check your connection and try again.";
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

async function saved(page, stars) {
    await expect(page.locator('#done').filter({ visible: true }), 'confirmation').toHaveText(`Saved: ${stars}. Change it above and press Update my feedback.`);
    await expect(page.locator('#status'), 'notice').toHaveText('Thanks! Your feedback is saved.');
    await expect(button(page, 'Update my feedback'), 'where the keyboard goes on').toBeFocused();
}

// The card looks saved only while it holds what is saved; else the line under the button says so.
async function unsaved(page) {
    await expect(page.locator('#done, #hint, #unsaved').filter({ visible: true }), 'line under the button').toHaveText('Your change is not saved yet: press Update my feedback.');
    await expect(page.locator('form.in'), 'saved look of the card').toHaveCount(0);
}

// Remove asks first: the second press counts half a second later.
async function removeRow(page, row) {
    await row.getByRole('button').click();
    await page.clock.fastForward(500);
    await row.getByRole('button').click();
}

// The server's answers to `method` for the own entry wait until the returned function is called.
async function late(page, method) {
    const released = Promise.withResolvers();
    await page.route('**/_bp/state/v1/feedback/me', async (route) => {
        if (route.request().method() !== method) return route.fallback();
        const response = await route.fetch();
        await released.promise;
        return route.fulfill({ response });
    });
    return released.resolve;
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
        const place = await page.locator('#send').evaluate((el) => el.offsetTop);

        // WHEN the visitor picks four stars, writes a comment and sends both
        await act(page);

        // THEN the page confirms them and the average counts them, also after a reload
        await saved(page, '4 stars');
        await expect(page.locator('#status'), 'notice has slid in').toHaveCSS('opacity', '1');
        await expect(page.locator('#word'), 'rating in words').toHaveText('Very good');
        await results(page, '4.0', 'from 1 rating', [0, 1, 0, 0, 0], ['4★']);
        await expect(page.locator('#send'), 'place of the button').toHaveJSProperty('offsetTop', place);
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await results(page, '4.0', 'from 1 rating', [0, 1, 0, 0, 0], ['4★']);
        await expect(star(page, '4 stars, very good'), 'saved rating').toBeChecked();
        await expect(comment(page), 'saved comment').toHaveValue('More breaks, please.');
        await expect(button(page, 'Update my feedback'), 'can be changed').toBeEnabled();
        expect(feedback(app), 'stored feedback').toEqual([{ rating: '4', text: 'More breaks, please.' }]);
    });
}

test('two visitors rate, one changes the rating; the author reads all feedback and removes one', async ({ app }) => {
    // GIVEN an author without feedback, whose empty list covers no text, and Ada, who gave five stars and wrote a comment
    const phone = { width: 375, theme: 'light' };
    const box = (await app.owner(phone)).locator('#owner-box');
    await expect.poll(() => box.evaluate(({ children: all, lastElementChild: line }) => [...all].filter((el) => el.getBoundingClientRect().bottom > line.getBoundingClientRect().top).map((el) => el.textContent)), 'the line and what it covers').toEqual(['No feedback yet.']);
    const ada = await app.visitor('ada', phone);
    await rate(ada, '5 stars, excellent', 'Loved it');
    await saved(ada, '5 stars');

    // WHEN Ben opens the page inside a frame, THEN he sees the average, but no comment and nothing of the author's
    const ben = (await app.visitor('ben', { ...phone, framed: true })).frameLocator('iframe');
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
    expect(feedback(app), 'stored feedback').toEqual([{ rating: '5', text: 'Loved it' }, { rating: '4', text: '' }]);

    // WHEN the author opens the page, THEN every rating is listed with its comment, the last changed first
    const author = await app.owner({ ...phone, now: Date.now() });
    const rows = author.locator('#owner-list li'), remove = rows.nth(1).getByRole('button');
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(rows, 'all feedback').toHaveText([/^★★★★☆\(no comment\)visitor \w{6} · .+Remove$/, /^★★★★★Loved itvisitor \w{6} · .+Remove$/]);
    await app.shot('375-light-author');
    await rate(author, '3 stars, good', 'Fine');
    await expect(rows, 'all feedback').toHaveText([/^★★★☆☆Fine/, /^★★★★☆/, /^★★★★★/]);

    // WHEN Remove is pressed twice, quickly, THEN it only asks, and the question goes away again
    await author.clock.fastForward(500);
    await remove.dblclick();
    await expect(remove, 'question').toHaveText('Sure?');
    await author.clock.fastForward(4_000);
    await expect(remove, 'after the question').toHaveText('Remove');
    const [loved, fine] = [{ rating: '5', text: 'Loved it' }, { rating: '3', text: 'Fine' }];
    expect(feedback(app), 'stored feedback').toEqual([loved, { rating: '4', text: '' }, fine]);

    // WHEN Remove cannot reach the server, THEN the reason stands in the row that was pressed
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.context().setOffline(true);
    await removeRow(author, rows.nth(1));
    await expect(rows.nth(1).getByText(OFFLINE), 'reason in the row').toBeInViewport({ ratio: 1 });
    await expect(remove, 'after a failed Remove').toHaveText('Remove');
    await author.context().setOffline(false);

    // WHEN it is pressed again half a second after the question, THEN exactly this feedback goes
    await removeRow(author, rows.nth(1));
    await expect(author.locator('#status', { hasText: /^Removed\.$/ }), 'notice').toBeInViewport({ ratio: 1 });
    await expect(remove, 'the next Remove').toBeFocused();
    await results(author, '4.0', 'from 2 ratings', [1, 0, 1, 0, 0], ['3★']);
    expect(feedback(app), 'stored feedback').toEqual([loved, fine]);

    // WHEN Ada changes only her comment, THEN the author's list follows by itself, the last changed first, and her row keeps the focus
    await comment(ada).fill('Loved it all');
    await button(ada, 'Update my feedback').click();
    await expect(rows, 'all feedback').toHaveText([/^★★★★★Loved it all/, /^★★★☆☆Fine/], { timeout: 10_000 });
    await expect(rows.first().getByRole('button'), 'Remove of the same feedback').toBeFocused();
});

test('Send without a star asks for one and keeps the comment; a copy that cannot save says so', async ({ app }) => {
    const page = await app.open({ width: 375 });
    await comment(page).fill('No stars yet');
    await button(page, 'Send feedback').click();
    await expect(page.locator('#stars + .err'), 'error under the stars').toHaveText('Pick from 1 to 5 stars first.');
    await expect(star(page, '1 star, poor'), 'where to go on').toBeFocused();
    await app.shot('375-light-error');
    await pick(page, '3 stars, good');
    await expect(page.locator('.err'), 'error after a pick').toBeHidden();
    await expect(comment(page), 'comment').toHaveValue('No stars yet');
    expect(feedback(app), 'stored feedback').toEqual([]);

    // WHEN the comment gets longer than the field holds, THEN the field says so
    await comment(page).focus();
    await page.keyboard.insertText('a'.repeat(600));
    await expect(page.locator('#text + .err'), 'limit').toHaveText('This field is full: 500 characters fit.');

    // WHEN saving fails once, THEN the page works; twice, it says when to come back; on a copy that never saves, only that
    let fails = 1;
    app.expectError(/status of 503/);
    await page.route('**/_bp/state/v1', (route) => (fails-- > 0 ? route.fulfill({ status: 503 }) : route.fallback()));
    await page.reload();
    await ready(page);
    fails = 2;
    await page.reload();
    await expect(page.locator('#note'), 'reason').toHaveText('Feedback is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await expect(page.locator('#note'), 'reason').toHaveText('This copy does not collect feedback.');
    await expect(page.locator('.lead, #fb, #result').filter({ visible: true }), 'intro, form and results').toHaveCount(0);
});

test('what is typed or picked is never lost; two tabs follow each other', async ({ app }) => {
    // GIVEN Ada picked stars, wrote a comment and reloads before she sends them, THEN both are still there
    const page = await app.open({ width: 375 });
    const answered = await late(page, 'PUT');
    await pick(page, '4 stars, very good');
    await comment(page).fill('Nice');
    await page.reload();
    await expect(star(page, '4 stars, very good'), 'stars not sent yet').toBeChecked();
    await expect(page.locator('#word'), 'rating in words').toHaveText('Very good');
    await expect(comment(page), 'comment not sent yet').toHaveValue('Nice');

    // WHEN she writes on while it is being saved, THEN the longer comment and the focus stay
    await button(page, 'Send feedback').click();
    await comment(page).fill('Nice rooms');
    answered();
    await expect(button(page, 'Update my feedback'), 'can be changed').toBeEnabled();
    await expect(page.locator('textarea:focus'), 'comment after the save').toHaveValue('Nice rooms');
    await unsaved(page);

    // WHEN she takes it back, THEN the card looks saved again
    await comment(page).fill('Nice');
    await expect(page.locator('form.in #done'), 'confirmation').toBeVisible();

    // WHEN she reloads and picks other stars before the saved feedback arrives, THEN the comment not sent yet and the pick stay
    await comment(page).fill('Nice rooms');
    const read = await late(page, 'GET');
    await page.reload();
    await pick(page, '2 stars, fair');
    read();
    await unsaved(page);
    await button(page, 'Update my feedback').click();
    await saved(page, '2 stars');

    // WHEN nothing can be read after a reload, THEN no number is claimed, and one press on Send still keeps what she leaves alone
    app.expectError(/ERR_FAILED/);
    await page.route('**/_bp/state/v1/feedback/**', (route) => route.abort());
    await page.reload();
    await expect(page.locator('.err'), 'error').toHaveText(OFFLINE);
    await results(page, '–', '', ['', '', '', '', ''], []);
    await page.unrouteAll();
    const again = await late(page, 'GET');
    await pick(page, '2 stars, fair');
    await button(page, 'Send feedback').click();
    await expect(page.locator('#status'), 'notice').toHaveText('Saving...');
    await expect(button(page, 'Send feedback'), 'a second press').toBeDisabled();
    again();
    await saved(page, '2 stars');
    expect(feedback(app), 'stored feedback').toEqual([{ rating: '2', text: 'Nice rooms' }]);

    // GIVEN other stars that could not be saved here, and a comment that she changed and took back
    const otherTab = await page.context().newPage();
    await otherTab.goto(page.url());
    await expect(button(otherTab, 'Update my feedback'), 'the other tab').toBeEnabled();
    await pick(page, '5 stars, excellent');
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await page.context().setOffline(true);
    await button(page, 'Update my feedback').click();
    await expect(page.locator('.err'), 'error').toHaveText(OFFLINE);
    await page.context().setOffline(false);
    for (const typed of ['Nice', 'Nice rooms']) await comment(page).fill(typed);

    // WHEN she changes the comment in another tab, THEN it comes here beside the picked stars before it is read again, and Update saves both
    await late(page, 'GET');
    await comment(otherTab).fill('Nice rooms, more breaks');
    await button(otherTab, 'Update my feedback').click();
    await expect(comment(page), 'comment from the other tab').toHaveValue('Nice rooms, more breaks');
    await unsaved(page);
    await button(page, 'Update my feedback').click();
    await saved(page, '5 stars');
    expect(feedback(app), 'stored feedback').toEqual([{ rating: '5', text: 'Nice rooms, more breaks' }]);

    // WHEN the answer to a save in the other tab comes only after a newer save here, THEN that tab shows the newer one
    const older = await late(otherTab, 'PUT');
    await comment(otherTab).fill('Old');
    await button(otherTab, 'Update my feedback').click();
    await expect.poll(() => feedback(app)[0].text, 'saved first').toBe('Old');
    await comment(page).fill('New');
    await button(page, 'Update my feedback').click();
    await saved(page, '5 stars');
    older();
    await expect(comment(otherTab), 'comment saved last').toHaveValue('New');
    await expect(otherTab.locator('form.in #done'), 'confirmation').toBeVisible();
});
