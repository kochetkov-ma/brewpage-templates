import { expect, matrix, test } from '../../tests/fixtures.js';

// One fixed day, so nothing here depends on when the test runs. Saved due days are counted from 1970.
const DAY = 24 * 60 * 60 * 1000, NOW = Date.UTC(2026, 5, 10, 10), TODAY = Math.floor(NOW / DAY);
const PROGRESS = '**/_bp/state/v1/progress/*', REFUSAL = { code: 'STATE_UNAVAILABLE', message: 'Saving is not available right now.' };

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const saved = (page, text = 'Progress saved for this browser.') => expect(page.locator('#saved'), 'saved line').toHaveText(text);
const stored = (app, all) => expect.poll(() => app.entries('progress').map((entry) => entry.value.c), 'stored progress').toEqual(all);
const open = (app, options) => app.open({ now: NOW, width: 375, ...options });
const deck = (grade) => Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`c${i + 1}`, grade]));
const turnTo = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

// The card on the table and the numbers beside it, dashes until saved progress is back: due today, then new cards, boxes 1 to 4, learned.
async function table(page, tag, front, due, piles) {
    await expect(page.locator('#tag'), 'where the card comes from').toHaveText(tag);
    await expect(page.locator('#front'), 'word on the card').toHaveText(front);
    await expect(page.locator('#n-due'), 'due today').toHaveText(due);
    await expect(page.locator('#piles b'), 'cards per box').toHaveText(piles);
}

// Keys act at once; a button that just came up waits .4 seconds for a pointer.
async function grade(page, name) {
    await expect(button(page, 'Show answer'), 'page is ready').toBeEnabled();
    await button(page, 'Show answer').press('Enter');
    await button(page, name).press(name === 'Again' ? '1' : '2');
}
const byTouch = (page, name) => button(page, name).tap();
const byKeyboard = (page, name) => page.keyboard.press({ 'Show answer': 'Space', Again: '1', 'Knew it': '2' }[name]);

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: a known card leaves for a day, a missed one comes back first`, async ({ app }) => {
        // GIVEN a deck nobody has studied
        const page = await open(app, { width, theme });
        await table(page, 'New card', 'hola', '12', ['12', '0', '0', '0', '0', '0']);
        await app.shot(`${width}-${theme}-start`);
        // WHEN the visitor knows the first card and uncovers the second, THEN the first one is in box 1
        await act(page, 'Show answer');
        await act(page, 'Knew it');
        await saved(page);
        await table(page, 'New card', 'gracias', '11', ['11', '1', '0', '0', '0', '0']);
        await act(page, 'Show answer');
        await expect(page.locator('#answer'), 'answer').toHaveText(/^\s*thank you\s+The reply is "de nada": you're welcome\.\s*$/);
        await expect(page.locator('.fly'), 'marks over the numbers').toHaveCount(0);
        await app.shot(`${width}-${theme}-done`);
        // WHEN they missed the second one, THEN it stays due and is the first card after a reload
        await act(page, 'Again');
        await table(page, 'New card', 'por favor', '11', ['10', '2', '0', '0', '0', '0']);
        await stored(app, [{ c1: [1, TODAY + 1], c2: [0, TODAY] }]);
        await page.reload();
        await table(page, 'Box 1 of 4', 'gracias', '11', ['10', '2', '0', '0', '0', '0']);
    });
}

test('a deck known on every visit rests longer each time until it is learned; double presses grade nothing', async ({ app }) => {
    // WHEN the visitor clicks the word, presses Space twice and misses the card, then taps twice, THEN a card is opened, but never graded unseen
    const page = await open(app), later = page.locator('#later');
    await table(page, 'New card', 'hola', '12', ['12', '0', '0', '0', '0', '0']);
    await page.locator('#front').click();
    for (const key of ['Space', 'Space', '1']) await page.keyboard.press(key);
    await table(page, 'New card', 'gracias', '12', ['11', '1', '0', '0', '0', '0']);
    await button(page, 'Show answer').dblclick();
    await expect(page.locator('#front'), 'word on the card').toHaveText('gracias');
    await button(page, 'Knew it').dblclick();
    await expect(page.locator('#answer'), 'the next answer').toHaveClass('answer off');
    // WHEN they know the others and, once that is saved, miss the last one again and know it at once, THEN all twelve wait in box 1 for tomorrow
    for (let left = 10; left > 0; left -= 1) await grade(page, 'Knew it');
    await stored(app, [{ ...deck([1, TODAY + 1]), c1: [0, TODAY] }]);
    for (const name of ['Again', 'Knew it']) await grade(page, name);
    await page.clock.runFor(2500); // The page saves at most every 2.5 seconds.
    await stored(app, [deck([1, TODAY + 1])]);
    await table(page, 'Done', 'All done for today', '0', ['0', '12', '0', '0', '0', '0']);
    await expect(later, 'goodbye').toHaveText('Next cards are due tomorrow.');
    // WHEN the page stays open past midnight, THEN it deals the same twelve again without a reload
    await page.clock.fastForward('24:00:00');
    await table(page, 'Box 1 of 4', 'hola', '12', ['0', '12', '0', '0', '0', '0']);
    // WHEN they know all twelve on each day they are due, THEN the deck moves up a box and rests twice as long
    for (const [day, tag, piles, rest] of [
        [1, 'Box 1 of 4', ['0', '0', '12', '0', '0', '0'], 2],
        [3, 'Box 2 of 4', ['0', '0', '0', '12', '0', '0'], 4],
        [7, 'Box 3 of 4', ['0', '0', '0', '0', '12', '0'], 8],
        [15, 'Box 4 of 4', ['0', '0', '0', '0', '0', '12'], 16],
    ]) {
        await page.clock.setSystemTime(NOW + day * DAY);
        await page.reload();
        await expect(page.locator('#tag'), `card on day ${day}`).toHaveText(tag);
        for (let left = 12; left > 0; left -= 1) await grade(page, 'Knew it');
        await table(page, 'Done', 'All done for today', '0', piles);
        await expect(later, `goodbye on day ${day}`).toHaveText(`Next cards are due in ${rest} days.`);
    }
    await page.clock.runFor(2500);
    await stored(app, [deck([5, TODAY + 31])]);
    const author = await open(app, { visitor: 'owner' });
    await expect(author.locator('#owner-list li'), 'counts for the author').toHaveText(/ · 12 of 12 cards studied · 12 learned/);
});

test('a deck with mistakes in it deals its good cards only, one that cannot be read says that it is empty', async ({ app }) => {
    // GIVEN a deck whose author repeated an id, left out a side and an id, and typed markup
    const page = await open(app), good = [{ id: 'c1', front: '<b>uno</b>', back: 'one' }, { id: 'c2', front: 'dos', back: 'two' }];
    const mistakes = [{ id: 'c1', front: 'tres', back: 'three' }, { id: 'c3', front: 'cuatro' }, { front: 'cinco', back: 'five' }];
    const cards = JSON.stringify([good[0], ...mistakes, good[1]]);
    await app.edited(page, 'deck', () => cards);
    await table(page, 'New card', '<b>uno</b>', '2', ['2', '0', '0', '0', '0', '0']);
    await grade(page, 'Knew it');
    await table(page, 'New card', 'dos', '1', ['1', '1', '0', '0', '0', '0']);
    // WHEN the last bracket is missing, THEN the page says that there are no cards and offers no button to grade one
    await app.edited(page, 'deck', () => cards.slice(0, -1));
    await table(page, 'No cards', 'This deck has no cards yet', '0', ['0', '0', '0', '0', '0', '0']);
    await expect(button(page, 'Show answer'), 'Show answer').toBeHidden();
});

test('a browser that blocks its storage: the page says how long progress lasts and still counts it', async ({ app }) => {
    const page = await open(app);
    await app.withoutStorage(page);
    await expect(page.locator('#note'), 'note').toHaveText('Progress is not saved here: it lasts until you reload.');
    await grade(page, 'Knew it');
    await table(page, 'New card', 'gracias', '11', ['11', '1', '0', '0', '0', '0']);
    await saved(page, '');
});

test('two visitors study apart, one inside a frame; the author removes one', async ({ app }) => {
    // GIVEN Ada knew one card
    const ada = await open(app);
    await grade(ada, 'Knew it');
    // WHEN Ben opens it inside a frame on another page, THEN his deck is new and nothing of the author's is there
    const ben = (await open(app, { visitor: 'ben', framed: true })).frameLocator('iframe');
    await table(ben, 'New card', 'hola', '12', ['12', '0', '0', '0', '0', '0']);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await app.shot('375-light-framed');
    await grade(ben, 'Again');
    await stored(app, [{ c1: [1, TODAY + 1] }, { c1: [0, TODAY] }]);
    // WHEN the author opens the page, THEN there is one line of counts per visitor
    const author = await open(app, { visitor: 'owner' }), rows = author.locator('#owner-list li');
    const line = /^Visitor \w{6} · 1 of 12 cards studied · 0 learned\w{3} \d+, \d{4}, .+Remove$/;
    await expect(rows, 'all learners').toHaveText([line, line]);
    await app.shot('375-light-author');
    // WHEN the author removes the newest, after a slip and a lost connection, THEN only Ben's progress is gone
    await app.nearlyRemoveRow(author, rows.first());
    await app.removeRow(author, rows.first());
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(rows.getByRole('button'), 'the next Remove').toBeFocused();
    await stored(app, [{ c1: [1, TODAY + 1] }]);
    // WHEN the author knows a card too, THEN that row says You
    await grade(author, 'Knew it');
    await saved(author);
    await button(author, 'Refresh').click();
    await expect(rows, 'own row and Ada').toHaveText([/^You · 1 of 12 cards studied · 0 learned/, line]);
});

test('no refused save or reset loses a grade, two tabs go on from each other', async ({ app }) => {
    // WHEN the server refuses a grade, THEN the page says so and saves it ten seconds later
    const page = await open(app), other = await app.tab(page), error = page.locator('.err');
    await app.refuse(page, PROGRESS, { method: 'PUT', json: REFUSAL });
    await grade(page, 'Knew it');
    await expect(error, 'error under the button').toHaveText(REFUSAL.message);
    await saved(page, 'Not saved yet. Trying again soon.');
    await expect(page.locator('.fly'), 'marks over the numbers').toHaveCount(0);
    await app.shot('375-light-error', page);
    await page.clock.runFor(10_000);
    await saved(page);
    await expect(error, 'error once it is saved').toHaveCount(0);
    // WHEN the visitor misses the next card in the other tab, while that one still reads, THEN both tabs show both grades
    await table(other, 'New card', 'gracias', '11', ['11', '1', '0', '0', '0', '0']);
    const arrives = await app.hold(other, PROGRESS, { method: 'GET', times: 1, answer: true });
    await turnTo(other);
    await grade(other, 'Again');
    await stored(app, [{ c1: [1, TODAY + 1], c2: [0, TODAY] }]);
    await Promise.all([other.waitForResponse((response) => response.request().method() === 'GET'), arrives()]);
    await table(page, 'Box 1 of 4', 'gracias', '11', ['10', '2', '0', '0', '0', '0']);
    await table(other, 'New card', 'por favor', '11', ['10', '2', '0', '0', '0', '0']);
    // WHEN three quick grades and a reset, here and on a visit that cannot read them, do not reach the server, but two from the
    // visitor's phone do, THEN the next visit has them all; a card missed here and known there on one day stays missed
    await app.refuse(page, PROGRESS, { method: 'PUT', times: Infinity, json: REFUSAL });
    await app.refuse(page, PROGRESS, { method: 'DELETE', times: 2, json: REFUSAL });
    for (const name of ['Knew it', 'Again', 'Knew it']) await grade(page, name);
    const phone = await open(app);
    for (const name of ['Again', 'Knew it']) await grade(phone, name);
    await stored(app, [{ c1: [1, TODAY + 1], c2: [0, TODAY], c3: [1, TODAY + 1] }]);
    await button(page, 'Reset progress').dblclick();
    for (const name of ['Keep my progress', 'Reset progress', 'Yes, reset']) await button(page, name).click();
    await expect(error, 'error under the button').toHaveText(`Your progress was not reset. ${REFUSAL.message}`);
    const reading = '**/progress/me'; // Not PROGRESS: only this refusal ends below.
    await app.refuse(page, reading, { method: 'GET', times: Infinity, json: REFUSAL });
    await page.reload();
    for (const name of ['Reset progress', 'Yes, reset']) await button(page, name).click();
    await expect(error, 'error on the visit without progress').toHaveText(`Your progress was not reset. ${REFUSAL.message}`);
    await page.unroute(reading);
    await page.reload();
    await table(page, 'Box 1 of 4', 'por favor', '9', ['8', '4', '0', '0', '0', '0']);
    // WHEN the phone goes on before that save gets through, THEN its grades stay too
    for (const name of ['Again', 'Knew it']) await grade(phone, name);
    await stored(app, [{ c1: [1, TODAY + 1], c2: [0, TODAY], c3: [1, TODAY + 1], c4: [0, TODAY], c5: [1, TODAY + 1] }]);
    await page.unroute(PROGRESS);
    await page.clock.runFor(10_000);
    const both = { c1: [1, TODAY + 1], c2: [1, TODAY + 1], c3: [0, TODAY], c4: [0, TODAY], c5: [1, TODAY + 1] };
    await stored(app, [both]);
    // WHEN the phone, in sight all the time, goes on once more, THEN it saves its grade beside those of the other browser
    await grade(phone, 'Knew it');
    await stored(app, [{ ...both, c6: [1, TODAY + 1] }]);
    await table(phone, 'Box 1 of 4', 'por favor', '8', ['6', '6', '0', '0', '0', '0']);
    // WHEN the server takes the reset, THEN the deck is new in both tabs
    for (const name of ['Reset progress', 'Yes, reset']) await button(page, name).click();
    await expect(page.locator('#status'), 'notice').toHaveText('Progress reset: the deck starts again.');
    for (const tab of [page, other]) await table(tab, 'New card', 'hola', '12', ['12', '0', '0', '0', '0', '0']);
    await stored(app, []);
    // WHEN it is reset again while the other tab still reads before it saves a grade, THEN the old grades stay away from both
    await grade(page, 'Knew it');
    await stored(app, [{ c1: [1, TODAY + 1] }]);
    const answers = await app.hold(other, PROGRESS, { method: 'GET', times: 1, answer: true });
    await Promise.all([other.waitForRequest((request) => request.method() === 'GET'), grade(other, 'Knew it')]);
    for (const name of ['Reset progress', 'Yes, reset']) await button(page, name).click();
    await table(other, 'New card', 'hola', '12', ['12', '0', '0', '0', '0', '0']);
    answers();
    await stored(app, [{}]);
    for (const tab of [page, other]) await table(tab, 'New card', 'hola', '12', ['12', '0', '0', '0', '0', '0']);
});

test('a copy that cannot save keeps progress in this browser, until saving is back', async ({ app }) => {
    // GIVEN a card known on a visit whose first request failed
    const page = await open(app), note = page.locator('#note'), footer = page.getByText('What you enter is saved on BrewPage');
    const kept = ['Box 1 of 4', 'gracias', '11', ['10', '2', '0', '0', '0', '0']];
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await grade(page, 'Knew it');
    await stored(app, [{ c1: [1, TODAY + 1] }]);
    // WHEN the copy never saves, THEN it says so, keeps the grade in this browser and promises nothing else
    await app.withoutPageData(page);
    await grade(page, 'Knew it');
    await page.reload();
    await table(page, 'New card', 'gracias', '11', ['11', '1', '0', '0', '0', '0']);
    await expect(note, 'note').toHaveText('Your progress stays in this browser only.');
    await expect(footer, 'who can read it').toBeHidden();
    // WHEN saving fails for longer, THEN the note says until when progress is kept here
    await grade(page, 'Again');
    await page.unroute('**/_bp/state/v1');
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await expect(note, 'note')
        .toHaveText('Saving on BrewPage is not available right now. Reload the page or try again later. Until then your progress is kept in this browser.');
    // WHEN it is back in a new tab, THEN the card known twice today moved up once, the missed one is saved, and both tabs show it
    const other = await app.tab(page);
    await table(other, ...kept);
    await stored(app, [{ c1: [1, TODAY + 1], c2: [0, TODAY] }]);
    await turnTo(page);
    await table(page, ...kept);
    // WHEN the next visit cannot read that progress, THEN nothing says grades are saved, and a reset still removes it from the server
    await app.refuse(page, PROGRESS, { method: 'GET', json: REFUSAL });
    await page.reload();
    await expect(footer, 'who can read it').toBeHidden();
    for (const name of ['Reset progress', 'Yes, reset']) await button(page, name).click();
    await expect(page.locator('#status'), 'notice').toHaveText('Progress reset: the deck starts again.');
    await stored(app, []);
});
