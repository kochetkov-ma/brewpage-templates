import { createDev } from 'brewpage-data/dev';
import { read, settings } from '../../scripts/docs.mjs';
import { expect, matrix, test } from '../../tests/fixtures.js';

const PHONE = { width: 375, reducedMotion: true };
const NO_CODE = "Answers can't be checked on this page yet: it has no server code.";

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

async function solved(page, place, count) {
    await expect(page.locator('#solved'), 'open lock').toHaveText(`Unlocked! ${place} The answer: a keyboard`);
    await expect(page.locator('#count'), 'how many cracked it').toHaveText(count);
    await expect(answer(page), 'answer field').toBeHidden();
}

const byTouch = (page, text) => guess(page, text, 'tap');
// After a wrong answer the field is focused with its text selected: just type the next one.
const byKeyboard = (page, text) => page.keyboard.type(`${text}\n`);

// Answer, tries after it, reply: hints come with the third and the sixth try; another alphabet is an answer too, not an empty one.
const WRONG = [
    ['piano', 1, 'Not quite. Try again.'],
    ["It's a keybord", 2, 'So close! Check the spelling.'],
    ['computer', 3, 'Not quite. Try again.Hint: you probably used one today.'],
    ['   ', 3, 'Type an answer first.Hint: you probably used one today.'],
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
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await solved(page, "You're #1 to crack it.", '1 person cracked it');
        await expect(page.locator('#tries'), 'tries after a reload').toHaveText('Your tries: 7');
        expect(solves(app), 'stored solves').toEqual([{ n: 1, tries: 7 }]);
    });
}

test('visitors get their places, one of them in a frame, the author removes solves', async ({ app }) => {
    // GIVEN Ada cracked it inside a frame on another page
    const ada = (await app.visitor('ada', { ...PHONE, framed: true })).frameLocator('iframe');
    await ready(ada, 'Nobody has cracked it yet');
    await app.shot('375-light-framed');
    await guess(ada, 'I think the answer is a computer keyboard');
    await solved(ada, "You're #1 to crack it.", '1 person cracked it');

    // WHEN Ben cracks it too, with an accent, THEN he is second, in his other tab too, and sees nothing of the author's
    const ben = await app.visitor('ben', { ...PHONE, now: Date.now() }), bensTab = await app.tab(ben);
    await ready(bensTab, '1 person cracked it');
    await guess(ben, 'Kéyboard');
    for (const tab of [ben, bensTab]) await solved(tab, "You're #2 to crack it.", '2 people cracked it');
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN he opens the page again and the number is still the old one, THEN it does not contradict his place, but later it follows the server
    await ben.route(/_stats/, (route) => route.fulfill({ json: { count: 1, scope: 'all' } }));
    await ben.reload();
    await solved(ben, "You're #2 to crack it.", '2 people cracked it');
    await ben.clock.fastForward(7_000);
    await solved(ben, "You're #2 to crack it.", '1 person cracked it');

    // WHEN Ben answers again in a browser that forgot it, THEN he keeps his place
    const benAgain = await app.visitor('ben', PHONE);
    await guess(benAgain, 'keyboard');
    await solved(benAgain, 'You cracked it before: #2', '2 people cracked it');
    expect(solves(app), 'one solve each').toEqual([{ n: 1, tries: 1 }, { n: 2, tries: 1 }]);

    // WHEN the author cracks it too, in two words, THEN every solve is listed, the newest first
    const author = await app.owner({ ...PHONE, now: Date.now() }), authorsTab = await app.tab(author), rows = author.locator('#owner-list li');
    await guess(author, 'a key board');
    await solved(author, "You're #3 to crack it.", '3 people cracked it');
    await expect(rows, 'all solves').toHaveText([/^Solver #31 try · .+Remove$/, /^Solver #21 try · .+Remove$/, /^Solver #11 try · .+Remove$/]);
    await app.shot('375-light-author');

    // WHEN he removes his own solve, after a slip and a lost connection, THEN exactly that one goes and his lock is closed in both tabs
    await app.nearlyRemoveRow(author, rows.first());
    await app.removeRow(author, rows.first());
    await expect(rows, 'solves left').toHaveText([/^Solver #2/, /^Solver #1/]);
    for (const tab of [author, authorsTab]) await ready(tab, '2 people cracked it');

    // WHEN he removes Ada's solve, THEN her place is not given away again
    await app.removeRow(author, rows.last());
    await expect(author.locator('#count'), 'how many cracked it').toHaveText('1 person cracked it');
    const cleo = await app.visitor('cleo', PHONE);
    await guess(cleo, 'laptop keyboards');
    await solved(cleo, "You're #3 to crack it.", '2 people cracked it');
    expect(solves(app), 'stored solves').toEqual([{ n: 2, tries: 1 }, { n: 3, tries: 1 }]);

    // THEN the author's list follows with the next reading of the totals and the focus stays on Ben's Remove
    await author.clock.fastForward(7_000);
    await expect(rows, 'all solves').toHaveText([/^Solver #3/, /^Solver #2/]);
    await expect(rows.last().getByRole('button'), 'Remove of the same solve').toBeFocused();
});

test('without an answer, server code or Page data the page says why and counts no try', async ({ app }) => {
    // WHEN Unlock is pressed too early, THEN one line asks for an answer
    const page = await app.open(PHONE), reply = page.locator('#reply'), note = page.locator('#note');
    await guess(page, '   ');
    await expect(reply, 'error under the field').toHaveText('Type an answer first.');
    await app.shot('375-light-error');

    // WHEN the server refuses, THEN the visitor reads why, and how long a longer wait is; without server code no sentence promises a check
    const message = 'Too much at once. Try again in a moment.', within = (time) => `Too much at once. Try again in ${time}.`;
    const waits = [['60', message], ['61', within('2 minutes')], ['5400', within('90 minutes')], ['5401', within('2 hours')]];
    for (const [status, wait, says, promised] of [...waits.map((row) => [429, ...row, 2]), [404, '0', NO_CODE, 0]]) {
        await app.refuse(page, '**/_bp/lambda/v1/guess', { status, headers: { 'Retry-After': wait }, json: { message } });
        await guess(page, 'keyboard');
        await expect(reply, `reply to ${status}, wait ${wait}`).toHaveText(says);
        await expect(promises(page), 'sentences about checking and saving').toHaveCount(promised);
    }
    await expect(page.locator('#tries'), 'tries').toHaveText('');

    // WHEN the page is opened again, THEN it says so at once, until an answer works
    await page.reload();
    await expect(reply, 'reply after a reload').toHaveText(NO_CODE);
    await expect(promises(page), 'sentences about checking and saving').toHaveCount(0);
    await guess(page, 'piano');
    await expect(reply, 'reply of the server code').toHaveText('Not quite. Try again.');
    await expect(promises(page), 'sentences about checking and saving').toHaveCount(2);

    // WHEN saving fails once, THEN the page works; for longer, it says when to come back; on a copy that never saves, only that
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await ready(page, 'Nobody has cracked it yet');
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await expect(note, 'short failure').toHaveText("Answers can't be checked right now. Reload the page or try again later.");
    await app.withoutPageData(page);
    await expect(note, 'no saving at all').toHaveText('This copy does not check answers.');
    await expect(answer(page), 'answer field').toBeHidden();
    await expect(promises(page), 'sentences about checking and saving').toHaveCount(0);
});

// Answer as its author writes it into lambda.js, a guess one letter off, a right one. The second word is Greek: yogurt.
for (const [name, written, close, right] of [
    ['accents and a space', 'Crème brûlée', 'creme brule', 'A CREME-BRULEE!'],
    ['another alphabet', '\u0393\u03b9\u03b1\u03bf\u03cd\u03c1\u03c4\u03b9', '\u03b3\u03b9\u03b1\u03bf\u03c5\u03c1\u03c4\u03b1', '\u0393\u0399\u0391\u039f\u03a5\u03a1\u03a4\u0399'],
]) {
    test(`an author's own answer with ${name} opens the lock`, async ({ app }) => {
        const code = read('templates/riddle-lock/lambda.js').replace(/(?<=answers: )\[.*\]/, JSON.stringify([written]));
        const own = await createDev({ kind: 'html', state: settings('riddle-lock'), source: code });
        const page = await app.open(PHONE);
        await page.route('**/_bp/lambda/v1/guess', async (route) => route.fulfill({ json: await own.call('guess', route.request().postDataJSON()) }));
        await guess(page, close);
        await expect(page.locator('#reply'), 'reply to a near miss').toHaveText('So close! Check the spelling.');
        await guess(page, right);
        await expect(page.getByRole('heading', { name: 'Unlocked!' }), 'open lock').toBeVisible();
        await own.close();
    });
}
