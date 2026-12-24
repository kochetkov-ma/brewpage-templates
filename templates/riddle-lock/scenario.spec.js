import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const answer = (page) => page.getByLabel('Your answer');
const unlock = (page) => page.getByRole('button', { name: 'Unlock' });
const solves = (app) => app.entries('solves').map((entry) => entry.value);
// Sentences that are true only where answers are checked and places are kept.
const promises = (page) => page.getByText(/^The right answer opens the lock|are saved on BrewPage/).filter({ visible: true });
const GUESS = '**/_bp/lambda/v1/guess';
const NO_CODE = "Answers can't be checked on this page yet: it has no server code.";

// Unlock stays disabled until the page can save, so "enabled" means the page is ready.
async function ready(page, count) {
    await expect(unlock(page), 'page is ready').toBeEnabled();
    await expect(page.locator('#count'), 'how many cracked it').toHaveText(count);
}

async function guess(page, text, press = 'click') {
    await answer(page).fill(text);
    await unlock(page)[press]();
}

// Remove asks first: the second press counts half a second later.
async function removeRow(page, row) {
    await row.getByRole('button', { name: 'Remove' }).click();
    await page.clock.fastForward(500);
    await row.getByRole('button', { name: 'Sure?' }).click();
}

async function solved(page, place, count) {
    await expect(page.locator('#solved'), 'open lock').toHaveText(`Unlocked! ${place} The answer: a keyboard`);
    await expect(page.locator('#count'), 'how many cracked it').toHaveText(count);
    await expect(answer(page), 'answer field').toBeHidden();
}

const byTouch = (page, text) => guess(page, text, 'tap');
// After a wrong answer the field is focused with its text selected: just type the next one.
const byKeyboard = (page, text) => page.keyboard.type(`${text}\n`);

// Answer, tries after it, reply of the server code: hints come with the third and the sixth try.
const WRONG = [
    ['piano', 1, 'Not quite. Try again.'],
    ["It's a keybord", 2, 'So close! Check the spelling.'],
    ['computer', 3, 'Not quite. Try again.Hint: you probably used one today.'],
    ['   ', 3, 'Type an answer first.Hint: you probably used one today.'],
    ['\u03ba\u03bb\u03b5\u03b9\u03b4\u03af', 4, 'Not quite. Try again.Hint: you probably used one today.'], // another alphabet is an answer too, not an empty one
    ['key', 5, 'Not quite. Try again.Hint: you probably used one today.'],
    ['lock', 6, 'Not quite. Try again.Hint: it starts with K.'],
];

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: wrong answers get hints, the right one opens the lock for good`, async ({ app }) => {
        // GIVEN a riddle nobody has cracked
        const page = await app.open({ width, theme });
        await ready(page, 'Nobody has cracked it yet');
        expect(await page.content(), 'page source holds no answer').not.toMatch(/keyboard/i);
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor guesses wrong, THEN the server code answers each guess
        await answer(page).focus();
        for (const [text, tries, says] of WRONG) {
            await act(page, text);
            await expect(page.locator('#tries'), `tries after "${text}"`).toHaveText(`Your tries: ${tries}`);
            await expect(page.locator('#reply'), `reply to "${text}"`).toHaveText(says);
        }

        // WHEN the page is opened again before the next answer is sent, THEN the typed text and the earned hint are still there
        await answer(page).fill('Is it');
        await page.reload();
        await ready(page, 'Nobody has cracked it yet');
        await expect(answer(page), 'typed text after a reload').toHaveValue('Is it');
        await expect(page.locator('#reply'), 'hint after a reload').toHaveText('Hint: it starts with K.');

        // WHEN the answer is right, whatever its case and punctuation, THEN the lock opens and stays open
        await answer(page).focus();
        await act(page, '  A KEYBOARD! ');
        await solved(page, "You're #1 to crack it.", '1 person cracked it');
        await expect(page.getByRole('heading', { name: 'Unlocked!' }), 'result').toBeFocused();
        await app.shot(`${width}-${theme}-done`);

        // WHEN the number of solvers comes late after a reload, THEN the tries wait for it: alone they would jump aside
        const late = Promise.withResolvers();
        await page.route('**/_stats*', async (route) => { await late.promise; await route.continue(); });
        await page.reload();
        await expect(page.locator('#rank'), 'place after a reload').toHaveText('1');
        await expect(page.locator('#tries'), 'tries without the number').toBeHidden();
        late.resolve();
        await solved(page, "You're #1 to crack it.", '1 person cracked it');
        await expect(page.locator('#tries'), 'tries beside the number').toHaveText('Your tries: 7', { useInnerText: true });
        expect(solves(app), 'stored solves').toEqual([{ n: 1, tries: 7 }]);
    });
}

test('visitors get their places, one of them in a frame, the author removes solves', async ({ app }) => {
    // GIVEN Ada cracked it inside a frame on another page
    const phone = { width: 375, theme: 'light', reducedMotion: true };
    const ada = (await app.visitor('ada', { ...phone, framed: true })).frameLocator('iframe');
    await ready(ada, 'Nobody has cracked it yet');
    await app.shot('375-light-framed');
    await guess(ada, 'I think the answer is a computer keyboard');
    await solved(ada, "You're #1 to crack it.", '1 person cracked it');

    // WHEN Ben cracks it too, with an accent, THEN he is second, in his other tab too, and sees nothing of the author's
    const ben = await app.visitor('ben', phone), otherTab = await ben.context().newPage();
    await otherTab.goto(ben.url());
    await ready(otherTab, '1 person cracked it');
    await guess(ben, 'Kéyboard');
    await solved(ben, "You're #2 to crack it.", '2 people cracked it');
    await expect(otherTab.locator('#solved'), 'open lock in the other tab').toHaveText("Unlocked! You're #2 to crack it. The answer: a keyboard");
    await expect(answer(otherTab), 'answer field in the other tab').toBeHidden();
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN he opens the page again and the number is still the old one, THEN it does not contradict his place
    await ben.route(/_stats/, (route) => route.fulfill({ json: { count: 1, scope: 'all' } }));
    await ben.reload();
    await solved(ben, "You're #2 to crack it.", '2 people cracked it');
    await ben.unroute(/_stats/);

    // WHEN Ben answers again in a browser that forgot it, THEN he keeps his place
    const benAgain = await app.visitor('ben', phone);
    await guess(benAgain, 'keyboard');
    await solved(benAgain, 'You cracked it before: #2', '2 people cracked it');
    expect(solves(app), 'one solve each').toEqual([{ n: 1, tries: 1 }, { n: 2, tries: 1 }]);

    // WHEN the author cracks it too, in two words, THEN every solve is listed, the newest first
    const author = await app.owner({ ...phone, now: Date.now() }), authorTab = await author.context().newPage();
    await authorTab.goto(author.url());
    const rows = author.locator('#owner-list li'), top = rows.first().getByRole('button');
    await guess(author, 'a key board');
    await solved(author, "You're #3 to crack it.", '3 people cracked it');
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(rows, 'all solves').toHaveText([/^Solver #31 try · .+Remove$/, /^Solver #21 try · .+Remove$/, /^Solver #11 try · .+Remove$/]);
    await app.shot('375-light-author');

    // WHEN he presses Remove twice, quickly, THEN it only asks, and the question goes away again (rows that just moved take no press)
    await author.clock.fastForward(500);
    await top.dblclick();
    await expect(top, 'question after a double press').toHaveText('Sure?');
    await author.clock.fastForward(4_000);
    await expect(top, 'button after 4 seconds').toHaveText('Remove');

    // WHEN he confirms half a second after the first press, THEN exactly that solve goes, the number drops by one and his lock is closed
    await removeRow(author, rows.first());
    await expect(rows, 'solves left').toHaveText([/^Solver #2/, /^Solver #1/]);
    expect(await author.locator('#count').innerText(), 'how many cracked it, right after').toBe('2 people cracked it');
    for (const tab of [author, authorTab]) await expect(answer(tab), 'answer field, in his other tab too').toBeVisible();

    // WHEN the author removes Ada's solve, THEN her place is not given away again
    await author.clock.fastForward(500);
    await removeRow(author, rows.last());
    await expect(author.locator('#count'), 'how many cracked it').toHaveText('1 person cracked it');
    const cleo = await app.visitor('cleo', { ...phone, now: Date.now() });
    await ready(cleo, '1 person cracked it');
    await guess(cleo, 'laptop keyboards');
    await solved(cleo, "You're #3 to crack it.", '2 people cracked it');
    expect(solves(app), 'stored solves').toEqual([{ n: 2, tries: 1 }, { n: 3, tries: 1 }]);

    // THEN the author's list follows with the next reading of the totals and the focus stays on Ben's Remove
    await author.clock.fastForward(7_000);
    await expect(rows, 'all solves').toHaveText([/^Solver #3/, /^Solver #2/]);
    await expect(rows.last().getByRole('button'), 'Remove of the same solve').toBeFocused();

    // WHEN every solve is removed, THEN Cleo's lock stays open and the number follows the server
    for (const left of [1, 0]) {
        await author.clock.fastForward(500);
        await removeRow(author, rows.first());
        await expect(rows, 'solves left').toHaveCount(left);
    }
    await expect(author.locator('#owner-status'), 'answer to the last Remove').toBeFocused();
    await expect(author.locator('#count'), 'how many cracked it').toHaveText('Nobody has cracked it yet');
    await cleo.clock.fastForward(7_000);
    await solved(cleo, "You're #3 to crack it.", 'Nobody has cracked it yet');
});

test('without an answer, server code or Page data the page says why and counts no try', async ({ app }) => {
    // GIVEN a slow line, THEN the page says that it loads until Unlock is ready
    const page = await app.open({ width: 375 }), reply = page.locator('#reply'), late = Promise.withResolvers();
    await page.route('**/_bp/state/v1', async (route) => { await late.promise; await route.continue(); });
    await page.reload();
    await expect(reply, 'line under the field').toHaveText('Loading...');
    late.resolve();
    await expect(reply, 'line under the field').toHaveText('');

    // WHEN Unlock is pressed too early, THEN one line asks for an answer and goes with the first letter
    await guess(page, '   ');
    await expect(reply, 'error under the field').toHaveText('Type an answer first.');
    await app.shot('375-light-error');
    await answer(page).fill('k');
    await expect(reply, 'error after typing').toHaveText('');

    // WHEN the server refuses, THEN the visitor reads why; without server code nobody asks it a second time
    const busy = 'Too many tries. Wait a minute.';
    let asks = 0, status;
    await page.route(GUESS, (route) => { asks += 1; return route.fulfill({ status, json: { status, message: busy } }); });
    for (const [code, says, asked, promised] of [[429, busy, 1, 2], [404, NO_CODE, 2, 0], [404, NO_CODE, 2, 0]]) {
        status = code;
        app.expectError(new RegExp(`status of ${status}`));
        await guess(page, 'keyboard');
        await expect(reply, `reply to ${status}`).toHaveText(says);
        await expect(answer(page), 'answer field').toBeFocused();
        await expect(promises(page), 'sentences about checking and saving').toHaveCount(promised);
        expect(asks, 'questions to the server').toBe(asked);
    }
    await expect(page.locator('#tries'), 'tries').toHaveText('');

    // WHEN the page is opened again, THEN it says so at once, a new tab does not, and the first answer that works ends it
    await page.reload();
    await expect(reply, 'reply after a reload').toHaveText(NO_CODE);
    await expect(promises(page), 'sentences about checking and saving').toHaveCount(0);
    await page.unroute(GUESS);
    const tab = await page.context().newPage();
    await tab.goto(page.url());
    await expect(promises(tab), 'sentences in a new tab').toHaveCount(2);
    await guess(page, 'piano');
    await expect(reply, 'reply of the server code').toHaveText('Not quite. Try again.');
    await expect(promises(page), 'sentences about checking and saving').toHaveCount(2);

    // WHEN saving fails once, THEN the page works; twice, it says when to come back; on a copy that never saves, only that
    const fails = (times) => page.route('**/_bp/state/v1', (route) => (times-- > 0 ? route.fulfill({ status: 503 }) : route.fallback())).then(() => page.reload());
    app.expectError(/status of 503/);
    await fails(1);
    await expect(unlock(page), 'saving works at the second try').toBeEnabled();
    await fails(2);
    await expect(page.locator('#note'), 'short failure').toHaveText("Answers can't be checked right now. Reload the page or try again later.");
    await app.withoutPageData(page);
    await expect(page.locator('#note'), 'no saving at all').toHaveText('This copy does not check answers.');
    await expect(answer(page), 'answer field').toBeHidden();
    await expect(promises(page), 'sentences about checking and saving').toHaveCount(0);
});
