import { expect, matrix, test } from '../../tests/fixtures.js';

const PHONE = { width: 375 };

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const votes = (app) => app.entries('votes').map((entry) => entry.value.choice);

// Vote stays disabled until saved votes can be read, so "enabled" means the page is ready.
async function ready(page, total) {
    await expect(button(page, 'Vote'), 'page is ready').toBeEnabled();
    await expect(page.locator('#total'), 'votes so far').toHaveText(total);
}

async function vote(page, option, save = 'Vote') {
    await page.getByLabel(option).check();
    await button(page, save).click();
}

// The page reads the totals every 5 seconds: moves its clock on to the next reading and waits for that.
const nextTotals = (page) => Promise.all([page.waitForResponse(/_stats/), page.clock.fastForward(7_000)]);

// What each option shows beside its name, then the options marked as the visitor's own (one or none).
async function results(page, [pizza, ramen, salad], own) {
    const line = (name, shown) => `${name} ${shown} ${shown.endsWith(' 1') ? 'vote' : 'votes'}`;
    const lines = [line('🍕 Pizza place', pizza), line('🍜 Ramen bar', ramen), line('🥗 Salad corner', salad)];
    await expect(page.locator('#res .bar'), 'results').toHaveText(lines, { useInnerText: true });
    await expect(page.locator('#res .mine .txt'), 'own vote').toHaveText(own);
}

const byTouch = (page) => page.getByText('Ramen bar').first().tap().then(() => button(page, 'Vote').tap());
const byKeyboard = async (page) => { for (const key of ['Tab', 'ArrowDown', 'Enter']) await page.keyboard.press(key); };

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: a vote is counted and stays after a reload`, async ({ app }) => {
        // GIVEN a poll nobody has voted in
        const page = await app.open({ width, theme });
        await ready(page, '0 votes so far');
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor picks the second option and votes
        await act(page);

        // THEN the results show that vote, also after a reload
        await expect(page.locator('#status'), 'notice').toHaveText('Thanks! Your vote is counted.');
        await expect(page.locator('#status'), "place of the notice, below BrewPage's own line at 8 to 54 px").toHaveJSProperty('offsetTop', 72);
        await results(page, ['0% 0', 'Top pick 100% 1', '0% 0'], ['Ramen bar']);
        await expect(page.locator('#res-h'), 'where the keyboard goes on').toBeFocused();
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await results(page, ['0% 0', 'Top pick 100% 1', '0% 0'], ['Ramen bar']);
        expect(votes(app), 'stored votes').toEqual(['ramen']);
    });
}

test('two visitors vote and change, the author removes a vote', async ({ app }) => {
    // GIVEN Ada voted for ramen
    const ada = await app.visitor('ada', PHONE);
    await vote(ada, 'Ramen bar');
    await results(ada, ['0% 0', 'Top pick 100% 1', '0% 0'], ['Ramen bar']);

    // WHEN Ben looks before he votes, THEN he sees her vote, none of his own and nothing of the author's
    const ben = await app.visitor('ben', PHONE);
    await ready(ben, '1 vote so far');
    await button(ben, 'View results').click();
    await results(ben, ['0% 0', 'Top pick 100% 1', '0% 0'], []);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN he votes for ramen and then changes to pizza, THEN his one vote moves and the tie has no top pick
    await button(ben, 'Back to vote').click();
    await vote(ben, 'Ramen bar');
    await results(ben, ['0% 0', 'Top pick 100% 2', '0% 0'], ['Ramen bar']);
    await button(ben, 'Change vote').click();
    await vote(ben, 'Pizza place', 'Save my vote');
    await results(ben, ['50% 1', '50% 1', '0% 0'], ['Pizza place']);
    expect(votes(app), 'stored votes').toEqual(['ramen', 'pizza']);

    // WHEN the author opens the page, THEN every vote is listed, the newest first
    const author = await app.owner({ ...PHONE, now: Date.now() }), rows = author.locator('#owner-list li');
    await expect(rows, 'all votes').toHaveText([/^Pizza placevisitor \w{6} · .+Remove$/, /^Ramen barvisitor \w{6} · .+Remove$/]);
    await app.shot('375-light-author');

    // WHEN the author removes Ben's vote, after a slip and a lost connection, THEN exactly that vote goes
    await app.nearlyRemoveRow(author, rows.first());
    await app.removeRow(author, rows.first());
    await expect(rows, 'votes left').toHaveText([/^Ramen bar/]);
    await expect(rows.getByRole('button'), 'the next Remove').toBeFocused();
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(author.locator('#total'), 'votes so far').toHaveText('1 vote so far');
    expect(votes(app), 'stored votes').toEqual(['ramen']);

    // WHEN Ben votes again, THEN the author's list follows by itself and the focus stays on Ada's Remove
    await ben.reload();
    await vote(ben, 'Salad corner');
    await results(ben, ['0% 0', '50% 1', '50% 1'], ['Salad corner']);
    await nextTotals(author);
    await expect(rows, 'all votes').toHaveText([/^Salad corner/, /^Ramen bar/]);
    await expect(rows.last().getByRole('button'), 'Remove of the same vote').toBeFocused();

    // WHEN the author votes too, THEN the row of the own vote says so
    await vote(author, 'Ramen bar');
    await nextTotals(author);
    await expect(rows, 'all votes').toHaveText([/^Ramen baryou · .+Remove$/, /^Salad cornervisitor/, /^Ramen barvisitor/]);
});

test('no choice, a refusal or a double press loses nothing; two tabs share one vote', async ({ app }) => {
    const page = await app.open({ ...PHONE, now: Date.now() });
    const error = page.locator('.err'), notice = page.locator('#status'), salad = page.getByLabel('Salad corner');

    // WHEN Vote is pressed without a choice, THEN one line asks for it until a choice is made
    await button(page, 'Vote').click();
    await expect(error, 'error under the buttons').toHaveText('Pick one first.');
    await app.shot('375-light-error');
    await salad.check();
    await expect(error, 'error after a choice').toHaveCount(0);

    // WHEN the server refuses the vote, THEN the page says why, and the choice is still picked, also after a reload
    await app.refuse(page, '**/votes/me', { method: 'PUT', json: { message: 'The poll is busy.' } });
    await button(page, 'Vote').click();
    await expect(error, 'error under the buttons').toHaveText('The poll is busy.');
    await page.reload();
    await ready(page, '0 votes so far');
    await expect(salad, 'choice after a reload').toBeChecked();

    // WHEN he votes, wants to change it and presses Cancel twice, quickly, THEN the second press does not reach Remove vote
    await button(page, 'Vote').click();
    await button(page, 'Change vote').click();
    await expect(salad, 'his old choice').toBeChecked();
    await button(page, 'Cancel').dblclick();
    await results(page, ['0% 0', '0% 0', 'Top pick 100% 1'], ['Salad corner']);
    await expect(notice, 'notice').toHaveText('Thanks! Your vote is counted.');

    // WHEN he changes it in another tab, THEN it is still one vote, and this tab shows the new one as his
    const other = await app.tab(page);
    await button(other, 'Change vote').click();
    await vote(other, 'Pizza place', 'Save my vote');
    await expect(page.locator('#res .mine .txt'), 'own vote').toHaveText(['Pizza place']);
    await nextTotals(page);
    await results(page, ['Top pick 100% 1', '0% 0', '0% 0'], ['Pizza place']);

    // WHEN he takes his vote back here, THEN the poll is empty again and the other tab can vote
    await button(page, 'Remove vote').click();
    await expect(notice, 'notice').toHaveText('Your vote is removed.');
    await ready(page, '0 votes so far');
    await expect(button(other, 'Vote'), 'the other tab can vote again').toBeEnabled();
    expect(votes(app), 'stored votes').toEqual([]);
});

test('works inside a frame on another page; a copy that cannot save says so and promises no vote', async ({ app }) => {
    const poll = (await app.open({ ...PHONE, framed: true })).frameLocator('iframe');
    await ready(poll, '0 votes so far');
    await app.shot('375-light-framed');
    await vote(poll, 'Salad corner');
    // This narrow there is no room for "Top pick".
    await results(poll, ['0% 0', '0% 0', '100% 1'], ['Salad corner']);

    // WHEN saving fails once, THEN the page works; for longer, it says when to come back; on a copy that never saves, only that
    const page = await app.visitor('ben', PHONE), note = page.locator('#note');
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await ready(page, '1 vote so far');
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await expect(note, 'short failure').toHaveText('Voting is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await expect(note, 'no saving at all').toHaveText('This copy does not collect votes.');
    await expect(page.locator('#poll, #rule, #privacy').filter({ visible: true }), 'poll and words about saving').toHaveCount(0);
});
