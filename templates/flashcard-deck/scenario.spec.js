import { expect, matrix, test } from '../../tests/fixtures.js';

// One fixed day, so nothing here depends on when the test runs. Saved due days are counted from 1970.
const DAY = 24 * 60 * 60 * 1000, NOW = Date.UTC(2026, 5, 10, 10), TODAY = Math.floor(NOW / DAY);

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const progress = (app) => app.entries('progress').map((entry) => entry.value.c);
const stored = (app, all) => expect.poll(() => progress(app), 'stored progress').toEqual(all);
// Show answer stays disabled until saved progress is back, so "enabled" means the page is ready.
const ready = (page) => expect(button(page, 'Show answer'), 'page is ready').toBeEnabled();
const open = (app, options) => app.open({ now: NOW, ...options });
const turnTo = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

// The card on the table and the numbers beside it: due today, then new cards, boxes 1 to 4, learned.
async function table(page, tag, front, due, piles) {
    await expect(page.locator('#tag'), 'where the card comes from').toHaveText(tag);
    await expect(page.locator('#front'), 'word on the card').toHaveText(front);
    await expect(page.locator('#n-due'), 'due today').toHaveText(due);
    await expect(page.locator('#piles b'), 'cards per box').toHaveText(piles);
}

// Keys act at once; a button that just came up waits .4 seconds for a pointer.
const grade = (page, name) => button(page, 'Show answer').press('Enter').then(() => button(page, name).press(name === 'Again' ? '1' : '2'));
const byTouch = (page, name) => button(page, name).tap();
const byKeyboard = (page, name) => page.keyboard.press({ 'Show answer': 'Space', Again: '1', 'Knew it': '2' }[name]);

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: a known card leaves for a day, a missed one comes back first`, async ({ app }) => {
        // GIVEN a deck nobody has studied, its answers covered
        const page = await open(app, { width, theme });
        await ready(page);
        await table(page, 'New card', 'hola', '12', ['12', '0', '0', '0', '0', '0']);
        await app.shot(`${width}-${theme}-start`);
        // WHEN the visitor knows the first card and uncovers the second
        await act(page, 'Show answer');
        await act(page, 'Knew it');
        await expect(page.locator('#saved'), 'saved line').toHaveText('Progress saved for this browser.');
        await table(page, 'New card', 'gracias', '11', ['11', '1', '0', '0', '0', '0']);
        await act(page, 'Show answer');
        await expect(page.locator('#answer'), 'answer').toHaveText(/^\s*thank you\s+The reply is "de nada": you're welcome\.\s*$/);
        await expect(page.locator('.fly'), 'marks over the numbers').toHaveCount(0);
        await app.shot(`${width}-${theme}-done`);
        // WHEN they missed it, THEN it stays due and is the first card after a reload
        await act(page, 'Again');
        await table(page, 'New card', 'por favor', '11', ['10', '2', '0', '0', '0', '0']);
        await stored(app, [{ c1: [1, TODAY + 1], c2: [0, TODAY] }]);
        await page.reload();
        await ready(page);
        await table(page, 'Box 1 of 4', 'gracias', '11', ['10', '2', '0', '0', '0', '0']);
    });
}

test('a deck known on every visit rests longer each time until it is learned', async ({ app }) => {
    const page = await open(app, { width: 1280 });
    // Day of the visit, tag of its cards, the piles after it and when the page says to come back.
    for (const [day, tag, piles, later] of [
        [0, 'New card', ['0', '12', '0', '0', '0', '0'], 'Next cards are due tomorrow.'],
        [1, 'Box 1 of 4', ['0', '0', '12', '0', '0', '0'], 'Next cards are due in 2 days.'],
        [3, 'Box 2 of 4', ['0', '0', '0', '12', '0', '0'], 'Next cards are due in 4 days.'],
        [7, 'Box 3 of 4', ['0', '0', '0', '0', '12', '0'], 'Next cards are due in 8 days.'],
        [15, 'Box 4 of 4', ['0', '0', '0', '0', '0', '12'], 'Next cards are due in 16 days.'],
        [31, 'Learned', ['0', '0', '0', '0', '0', '12'], 'Next cards are due in 16 days.'],
    ]) {
        await page.clock.setSystemTime(NOW + day * DAY);
        await page.reload();
        await ready(page);
        await expect(page.locator('#tag'), `card on day ${day}`).toHaveText(tag);
        for (let left = 12; left > 0; left -= 1) {
            await expect(page.locator('#n-due'), `due on day ${day}`).toHaveText(`${left}`);
            await grade(page, 'Knew it');
        }
        await table(page, 'Done', 'All done for today', '0', piles);
        await expect(page.locator('#later'), `goodbye on day ${day}`).toHaveText(later);
        // The page saves at most every 2.5 seconds.
        await page.clock.runFor(2500);
        await expect.poll(() => Object.values(progress(app)[0]).filter(([box]) => box === piles.indexOf('12')).length, 'stored cards').toBe(12);
    }
});

test('a page left open overnight deals the new day, the missed card among the others', async ({ app }) => {
    // WHEN the visitor presses Space twice, then taps Show answer twice, THEN the card is open each time and not graded
    const page = await open(app, { width: 375 });
    await ready(page);
    for (const key of ['Space', 'Space', '1']) await page.keyboard.press(key);
    await table(page, 'New card', 'gracias', '12', ['11', '1', '0', '0', '0', '0']);
    const { width, y } = await button(page, 'Show answer').boundingBox();
    await button(page, 'Show answer').dblclick({ position: { x: width * 0.75, y: 20 } });
    await expect(button(page, 'Again'), 'the open card').toBeVisible();
    await expect(page.locator('#n-due'), 'due today').toHaveText('12');
    // WHEN they press Knew it twice, quickly, THEN the next answer stays covered
    await button(page, 'Knew it').dblclick();
    await expect(page.locator('#answer'), 'the next answer').toHaveClass('answer off');
    // WHEN they know the others and then the missed one too, THEN all twelve wait in box 1, the buttons still in place
    for (let left = 11; left > 1; left -= 1) await grade(page, 'Knew it');
    expect((await button(page, 'Show answer').boundingBox()).y, 'top of the button').toBe(y);
    await grade(page, 'Knew it');
    await table(page, 'Done', 'All done for today', '0', ['0', '12', '0', '0', '0', '0']);
    // WHEN the page stays open past midnight, THEN it deals the same twelve again without a reload
    await page.clock.fastForward('24:00:00');
    await table(page, 'Box 1 of 4', 'hola', '12', ['0', '12', '0', '0', '0', '0']);
    await expect(button(page, 'Show answer'), 'next step').toBeFocused();
});

test('two visitors study apart, one inside a frame; the author sees counts and removes one; a visitor starts again', async ({ app }) => {
    // GIVEN Ada knew one card
    const ada = await open(app, { width: 375, visitor: 'ada' });
    await grade(ada, 'Knew it');
    await expect(ada.locator('#saved'), 'saved line').toHaveText('Progress saved for this browser.');
    // WHEN Ben opens it inside a frame on another page, THEN his deck is new and nothing of the author's is there
    const ben = (await open(app, { width: 375, visitor: 'ben', framed: true })).frameLocator('iframe');
    await ready(ben);
    await table(ben, 'New card', 'hola', '12', ['12', '0', '0', '0', '0', '0']);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await app.shot('375-light-framed');
    await grade(ben, 'Again');
    await stored(app, [{ c1: [1, TODAY + 1] }, { c1: [0, TODAY] }]);
    // WHEN the author opens the page, THEN there is one line of counts per visitor, the newest first
    const author = await open(app, { width: 375, visitor: 'owner' }), rows = author.locator('#owner-list li');
    const line = /^Visitor \w{6} · 1 of 12 cards studied · 0 learned\w{3} \d+, \d{4}, .+Remove$/;
    await expect(rows, 'all learners').toHaveText([line, line]);
    await app.shot('375-light-author');
    // WHEN the author double-clicks Remove on Ben's line, THEN it only asks and 4 seconds later the question is gone
    const remove = rows.first().getByRole('button');
    await remove.dblclick();
    await expect(remove, 'the question').toHaveText('Sure?');
    await author.clock.fastForward(4000);
    await expect(rows, 'all learners').toHaveText([line, line]);
    // WHEN they press it and half a second later the question, THEN only Ben's progress is gone and the next Remove has the focus
    await remove.click();
    await author.clock.fastForward(500);
    await remove.click();
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(rows.getByRole('button'), 'the next Remove').toBeFocused();
    await stored(app, [{ c1: [1, TODAY + 1] }]);
    // WHEN Ada presses Enter twice on Reset, THEN nothing is lost: the second one lands on the harmless answer
    for (const name of ['Reset progress', 'Keep my progress']) await button(ada, name).press('Enter');
    await expect(button(ada, 'Show answer'), 'next step').toBeFocused();
    await table(ada, 'New card', 'gracias', '11', ['11', '1', '0', '0', '0', '0']);
    await button(ada, 'Reset progress').click();
    await button(ada, 'Yes, reset').click();
    await expect(ada.locator('#status'), 'notice').toHaveText('Progress reset: the deck starts again.');
    await table(ada, 'New card', 'hola', '12', ['12', '0', '0', '0', '0', '0']);
    await stored(app, []);
});

test('a grade the server refuses is named and tried again, two tabs go on from each other', async ({ app }) => {
    const page = await open(app, { width: 375 }), other = await page.context().newPage();
    await other.goto(page.url());
    await ready(page);
    await button(other, 'Show answer').click();
    const refusal = { status: 503, code: 'STATE_UNAVAILABLE', message: 'Saving is not available right now.' };
    await page.route('**/_bp/state/v1/progress/*', (route) => route.fulfill({ status: 503, json: refusal }), { times: 1 });
    app.expectError(/status of 503/);
    await grade(page, 'Knew it');
    await expect(page.locator('.err'), 'error under the button').toHaveText(refusal.message);
    await expect(page.locator('.fly'), 'marks over the numbers').toHaveCount(0);
    await expect(page.locator('#saved'), 'saved line').toHaveText('Not saved yet. Trying again soon.');
    await app.shot('375-light-error');
    await stored(app, []);
    await page.clock.runFor(10_000);
    await expect(page.locator('#saved'), 'saved line').toHaveText('Progress saved for this browser.');
    await expect(page.locator('.err'), 'error once it is saved').toHaveCount(0);
    await stored(app, [{ c1: [1, TODAY + 1] }]);
    // WHEN the visitor turns to the other tab and misses the next card before a slow answer is there, THEN both grades are stored
    await table(other, 'New card', 'gracias', '11', ['11', '1', '0', '0', '0', '0']);
    await expect(button(other, 'Show answer'), 'next step').toBeFocused();
    const { promise: graded, resolve: free } = Promise.withResolvers();
    const slow = (route) => Promise.all([route.fetch(), graded]).then(([response]) => route.fulfill({ response }));
    await other.route('**/_bp/state/v1/progress/*', slow, { times: 1 });
    await turnTo(other);
    await grade(other, 'Again');
    await Promise.all([other.waitForResponse((response) => response.request().method() === 'GET'), free()]);
    await stored(app, [{ c1: [1, TODAY + 1], c2: [0, TODAY] }]);
    await table(page, 'Box 1 of 4', 'gracias', '11', ['10', '2', '0', '0', '0', '0']);
    await table(other, 'New card', 'por favor', '11', ['10', '2', '0', '0', '0', '0']);
    // WHEN a grade still waits to be saved and the server refuses a reset, THEN nothing is lost
    await page.clock.pauseAt(NOW + 60 * 60 * 1000);
    await grade(page, 'Knew it');
    await page.route('**/_bp/state/v1/progress/*', (route) => route.fulfill({ status: 503, json: refusal }), { times: 1 });
    await button(page, 'Reset progress').click();
    await button(page, 'Yes, reset').click();
    await expect(page.locator('.err'), 'error under the button').toHaveText('Your progress was not reset. Saving is not available right now.');
    await page.clock.runFor(2500);
    await stored(app, [{ c1: [1, TODAY + 1], c2: [1, TODAY + 1] }]);
    // WHEN they leave right after two quick grades and that save gets lost, THEN the next visit has both and saves them
    for (const name of ['Knew it', 'Again']) await grade(page, name);
    const lose = (route) => (route.request().method() === 'PUT' ? route.fulfill({ status: 503, json: refusal }) : route.fallback());
    await page.route('**/_bp/state/v1/progress/*', lose);
    await page.reload();
    await table(page, 'Box 1 of 4', 'el agua', '9', ['8', '4', '0', '0', '0', '0']);
    await page.unroute('**/_bp/state/v1/progress/*', lose);
    await page.clock.runFor(10_000);
    await stored(app, [{ c1: [1, TODAY + 1], c2: [1, TODAY + 1], c3: [1, TODAY + 1], c4: [0, TODAY] }]);
});

test('a copy without Page data keeps progress in this browser, until saving is back', async ({ app }) => {
    // GIVEN a card known with saving
    const page = await open(app, { width: 375 }), kept = ['Box 1 of 4', 'gracias', '11', ['10', '2', '0', '0', '0', '0']];
    await grade(page, 'Knew it');
    await stored(app, [{ c1: [1, TODAY + 1] }]);
    await app.withoutPageData(page);
    await grade(page, 'Knew it');
    await page.reload();
    await table(page, 'New card', 'gracias', '11', ['11', '1', '0', '0', '0', '0']);
    await expect(page.locator('#note'), 'note').toHaveText('Your progress stays in this browser only.');
    await expect(page.getByText('What you enter is saved on BrewPage'), 'who can read it').toBeHidden();
    await stored(app, [{ c1: [1, TODAY + 1] }]);
    // WHEN saving fails twice, THEN the note says until when progress is kept here
    await grade(page, 'Again');
    let failures = 3;
    app.expectError(/status of 503/);
    await page.unroute('**/_bp/state/v1');
    await page.context().route('**/_bp/state/v1', (route) => (failures-- > 0 ? route.fulfill({ status: 503 }) : route.fallback()));
    await page.reload();
    await expect(page.locator('#note'), 'note').toHaveText('Saving on BrewPage is not available right now. Reload the page or try again later. Until then your progress is kept in this browser.');
    // WHEN it fails once and is back in a new tab, THEN the card known twice today moved up once,
    // the one missed meanwhile is saved too, and the first tab still shows all
    const other = await page.context().newPage();
    await other.goto(page.url());
    await expect(other.locator('#saved'), 'saved line').toHaveText('Progress saved for this browser.');
    await table(other, ...kept);
    await stored(app, [{ c1: [1, TODAY + 1], c2: [0, TODAY] }]);
    await turnTo(page);
    await table(page, ...kept);
});
