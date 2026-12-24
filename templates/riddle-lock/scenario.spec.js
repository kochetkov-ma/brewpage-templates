import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const answer = (page) => page.getByLabel('Your answer');
const unlock = (page) => page.getByRole('button', { name: 'Unlock' });
const solves = (app) => app.entries('solves').map((entry) => entry.value);
// Sentences that are true only where answers are checked and places are kept.
const promises = (page) => page.getByText(/^The right answer opens the lock|are saved on BrewPage/).filter({ visible: true });

// Unlock stays disabled until the page can save, so "enabled" means the page is ready.
async function ready(page, count) {
    await expect(unlock(page), 'page is ready').toBeEnabled();
    await expect(page.locator('#count'), 'how many cracked it').toHaveText(count);
}

async function guess(page, text, press = 'click') {
    await answer(page).fill(text);
    await unlock(page)[press]();
}

// The page reads the totals every 5 seconds: moves its clock on to the next reading and waits for that.
async function nextTotals(page) {
    const answer = page.waitForResponse(/_stats/);
    await page.clock.fastForward(7_000);
    await answer;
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
    // Another alphabet is an answer too, not an empty one.
    ['\u03ba\u03bb\u03b5\u03b9\u03b4\u03af', 4, 'Not quite. Try again.Hint: you probably used one today.'],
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

        // WHEN the page is opened again, THEN the earned hint is still there
        await page.reload();
        await ready(page, 'Nobody has cracked it yet');
        await expect(page.locator('#reply'), 'hint after a reload').toHaveText('Hint: it starts with K.');

        // WHEN the answer is right, whatever its case and punctuation, THEN the lock opens and stays open
        await answer(page).focus();
        await act(page, '  A KEYBOARD! ');
        await solved(page, "You're #1 to crack it.", '1 person cracked it');
        await expect(page.getByRole('heading', { name: 'Unlocked!' }), 'result').toBeFocused();
        await app.shot(`${width}-${theme}-done`);

        // WHEN the number of solvers comes late after a reload, THEN the tries wait for it: alone they would jump aside
        let arrive;
        const late = new Promise((done) => { arrive = done; });
        await page.route('**/_stats*', async (route) => { await late; await route.continue(); });
        await page.reload();
        await expect(page.locator('#rank'), 'place after a reload').toHaveText('1');
        await expect(page.locator('#tries'), 'tries without the number').toBeHidden();
        arrive();
        await solved(page, "You're #1 to crack it.", '1 person cracked it');
        await expect(page.locator('#tries'), 'tries beside the number').toBeVisible();
        await expect(page.locator('#tries'), 'tries').toHaveText('Your tries: 7');
        await expect(page.getByText('Answers are checked on a server by Brew Lambda'), 'how answers are checked').toBeVisible();
        expect(solves(app), 'stored solves').toEqual([{ n: 1, tries: 7 }]);
    });
}

test('visitors get their places, one of them in a frame, the author removes solves', async ({ app }) => {
    // GIVEN Ada cracked it inside a frame on another page
    const phone = { width: 375, theme: 'light', reducedMotion: true };
    const ada = (await app.visitor('ada', { ...phone, framed: true })).frameLocator('iframe');
    await ready(ada, 'Nobody has cracked it yet');
    await app.shot('375-light-framed');
    await guess(ada, "It's a keyboard");
    await solved(ada, "You're #1 to crack it.", '1 person cracked it');

    // WHEN Ben cracks it too, with an accent, THEN he is second, in his other tab too, and sees nothing of the author's
    const ben = await app.visitor('ben', phone), otherTab = await ben.context().newPage();
    await otherTab.goto(ben.url());
    await ready(otherTab, '1 person cracked it');
    await ready(ben, '1 person cracked it');
    await guess(ben, 'Kéyboard');
    await solved(ben, "You're #2 to crack it.", '2 people cracked it');
    await expect(otherTab.locator('#solved'), 'open lock in the other tab').toHaveText("Unlocked! You're #2 to crack it. The answer: a keyboard");
    await expect(answer(otherTab), 'answer field in the other tab').toBeHidden();
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN Ben answers again in a browser that forgot it, THEN he keeps his place
    const benAgain = await app.visitor('ben', phone);
    await guess(benAgain, 'keyboard');
    await solved(benAgain, 'You cracked it before: #2', '2 people cracked it');
    expect(solves(app), 'one solve each').toEqual([{ n: 1, tries: 1 }, { n: 2, tries: 1 }]);

    // WHEN the author cracks it too, in two words, and removes that solve at once, THEN the number drops by one
    const solver = await app.owner(phone);
    await guess(solver, 'a key board');
    await solved(solver, "You're #3 to crack it.", '3 people cracked it');
    const remove = solver.getByRole('listitem').filter({ hasText: 'Solver #3' }).getByRole('button', { name: 'Remove' });
    await remove.click();
    await remove.waitFor({ state: 'detached' });
    expect(await solver.locator('#count').innerText(), 'how many cracked it, right after').toBe('2 people cracked it');

    // WHEN the second half of a double press hits the next row, THEN the author still finds both others, the newest first
    await solver.getByRole('button', { name: 'Remove' }).first().click();
    await expect(solver.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    const author = await app.owner(phone), rows = author.locator('#owner-list li');
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(rows, 'all solves').toHaveText([/^Solver #21 try · .+Remove$/, /^Solver #11 try · .+Remove$/]);
    await app.shot('375-light-author');

    // WHEN the author removes Ada's solve, THEN her place is not given away again
    await rows.last().getByRole('button', { name: 'Remove' }).click();
    await expect(author.locator('#count'), 'how many cracked it').toHaveText('1 person cracked it');
    const cleo = await app.visitor('cleo', phone);
    await guess(cleo, 'laptop keyboards');
    await solved(cleo, "You're #3 to crack it.", '2 people cracked it');

    // THEN the author's list follows by itself, the focus stays on Ben's Remove, and a press on a row that has just moved takes none
    // Looks in every frame: the press below must come within half a second.
    await author.waitForFunction(() => document.querySelectorAll('#owner-list li').length === 2, null, { timeout: 10_000 });
    await expect(rows.last().getByRole('button', { name: 'Remove' }), 'Remove of the same solve').toBeFocused();
    await rows.first().getByRole('button', { name: 'Remove' }).click();
    await expect(rows, 'all solves').toHaveText([/^Solver #3/, /^Solver #2/]);
    expect(solves(app), 'stored solves').toEqual([{ n: 2, tries: 1 }, { n: 3, tries: 1 }]);

    // WHEN Dan cracks it while the author's mouse rests on Cleo's Remove, THEN her row stays under it: a later press takes her solve, not his
    const desk = await app.owner({ width: 1280, now: Date.now() }), deskRows = desk.locator('#owner-list li');
    await deskRows.first().getByRole('button', { name: 'Remove' }).hover();
    const dan = await app.visitor('dan', phone);
    await guess(dan, 'keyboard');
    await solved(dan, "You're #4 to crack it.", '3 people cracked it');
    await nextTotals(desk);
    await expect(desk.locator('#count'), 'how many cracked it').toHaveText('3 people cracked it');
    await nextTotals(desk);
    await desk.mouse.down();
    await desk.mouse.up();
    await expect(deskRows, 'solves left').toHaveText([/^Solver #2/]);
    expect(solves(app), 'stored solves').toEqual([{ n: 2, tries: 1 }, { n: 4, tries: 1 }]);

    // WHEN the mouse leaves, THEN the list shows Dan too
    await desk.mouse.move(0, 0);
    await nextTotals(desk);
    await expect(deskRows, 'all solves').toHaveText([/^Solver #4/, /^Solver #2/]);

    // WHEN every solve is removed, THEN Cleo's open lock does not stand above "Nobody has cracked it yet"
    for (const left of [1, 0]) {
        await author.reload();
        await rows.first().getByRole('button', { name: 'Remove' }).click();
        await expect(rows, 'solves left').toHaveCount(left);
    }
    await expect(author.locator('#owner-status'), 'answer to the last Remove').toBeFocused();
    await expect(author.locator('#count'), 'how many cracked it').toHaveText('Nobody has cracked it yet');
    await cleo.reload();
    await solved(cleo, "You're #3 to crack it.", '1 person cracked it');
});

test('without an answer, server code or Page data the page says why and counts no try', async ({ app }) => {
    // GIVEN a visitor who presses Unlock too early: one line asks for an answer and goes with the first letter
    const page = await app.open({ width: 375 }), reply = page.locator('#reply');
    await guess(page, '   ');
    await expect(reply, 'error under the field').toHaveText('Type an answer first.');
    await expect(answer(page), 'answer field').toBeFocused();
    await app.shot('375-light-error');
    await answer(page).fill('k');
    await expect(reply, 'error after typing').toHaveText('');

    // WHEN the server refuses, THEN the visitor reads why; without server code nobody asks it a second time
    const busy = 'Too many tries. Wait a minute.', noCode = "Answers can't be checked on this page yet: it has no server code.";
    let asks = 0, status;
    await page.route('**/_bp/lambda/v1/guess', (route) => {
        asks += 1;
        return route.fulfill({ status, json: { status, message: busy } });
    });
    for (const [code, says, asked, promised] of [[429, busy, 1, 2], [404, noCode, 2, 0], [404, noCode, 2, 0]]) {
        status = code;
        app.expectError(new RegExp(`status of ${status}`));
        await guess(page, 'keyboard');
        await expect(reply, `reply to ${status}`).toHaveText(says);
        await expect(answer(page), 'answer field').toBeFocused();
        await expect(promises(page), 'sentences about checking and saving').toHaveCount(promised);
        expect(asks, 'questions to the server').toBe(asked);
    }
    await expect(page.locator('#tries'), 'tries').toHaveText('');

    // WHEN the copy cannot save at all, THEN the answer field is gone too
    await app.withoutPageData(page, 503);
    await expect(page.locator('#note'), 'reason').toHaveText("Answers can't be checked on this page.");
    await expect(answer(page), 'answer field').toBeHidden();
    await expect(promises(page), 'sentences about checking and saving').toHaveCount(0);
});
