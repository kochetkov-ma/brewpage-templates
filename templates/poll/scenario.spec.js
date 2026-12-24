import { expect, matrix, test } from '../../tests/fixtures.js';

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

// Presses a button and, as soon as the page has changed under the pointer, the same spot again.
async function pressTwice(page, target, changed) {
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    await target.click();
    await changed;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

// The page reads the totals every 5 seconds: moves its clock on to the next reading and waits for that.
async function nextTotals(page) {
    const answer = page.waitForResponse(/_stats/);
    await page.clock.fastForward(7_000);
    await answer;
}

// Remove asks first: the second press counts half a second later.
async function removeRow(page, row) {
    await row.getByRole('button', { name: 'Remove' }).click();
    await page.clock.fastForward(500);
    await row.getByRole('button', { name: 'Sure?' }).click();
}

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
        await results(page, ['0% 0', 'Top pick 100% 1', '0% 0'], ['Ramen bar']);
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await results(page, ['0% 0', 'Top pick 100% 1', '0% 0'], ['Ramen bar']);
        expect(votes(app), 'stored votes').toEqual(['ramen']);
    });
}

test('two visitors vote and change, the author removes a vote', async ({ app }) => {
    // GIVEN Ada voted for ramen
    const phone = { width: 375, theme: 'light' };
    const ada = await app.visitor('ada', phone);
    await vote(ada, 'Ramen bar');
    await results(ada, ['0% 0', 'Top pick 100% 1', '0% 0'], ['Ramen bar']);

    // WHEN Ben looks before he votes, THEN he sees her vote, none of his own and nothing of the author's
    const ben = await app.visitor('ben', phone);
    await ready(ben, '1 vote so far');
    await button(ben, 'View results').click();
    await results(ben, ['0% 0', 'Top pick 100% 1', '0% 0'], []);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN he votes for ramen and then changes to pizza, THEN his one vote moves and the tie has no top pick
    await button(ben, 'Back to vote').click();
    await vote(ben, 'Ramen bar');
    await results(ben, ['0% 0', 'Top pick 100% 2', '0% 0'], ['Ramen bar']);
    await button(ben, 'Change vote').click();
    await expect(ben.getByLabel('Ramen bar'), 'his old choice').toBeChecked();
    await vote(ben, 'Pizza place', 'Save my vote');
    await results(ben, ['50% 1', '50% 1', '0% 0'], ['Pizza place']);
    expect(votes(app), 'stored votes').toEqual(['ramen', 'pizza']);

    // WHEN the author opens the page, THEN every vote is listed, the newest first
    const author = await app.owner({ ...phone, now: Date.now() });
    const rows = author.locator('#owner-list li');
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(rows, 'all votes').toHaveText([/^Pizza placevisitor \w{6} · .+Remove$/, /^Ramen barvisitor \w{6} · .+Remove$/]);
    await app.shot('375-light-author');

    // WHEN the author presses Remove on Ben's vote twice, quickly, THEN it only asks, and the question goes away again
    const top = rows.first().getByRole('button');
    await pressTwice(author, top, expect(top, 'question').toHaveText('Sure?'));
    await expect(top, 'question after a double press').toHaveText('Sure?');
    await author.clock.fastForward(4_000);
    await expect(top, 'button after 4 seconds').toHaveText('Remove');
    expect(votes(app), 'stored votes').toEqual(['ramen', 'pizza']);

    // WHEN he confirms without a connection, THEN the reason stands in the row that was pressed
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.context().setOffline(true);
    await removeRow(author, rows.first());
    await expect(rows.first().getByText("Couldn't reach BrewPage. Check your connection and try again."), 'reason in the row').toBeInViewport({ ratio: 1 });
    await expect(top, 'button after the failure').toHaveText('Remove');
    await author.context().setOffline(false);

    // WHEN he confirms again half a second after the first press, THEN exactly that vote goes
    await removeRow(author, rows.first());
    await expect(rows, 'votes left').toHaveText([/^Ramen bar/]);
    await expect(top, 'the next Remove').toBeFocused();
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(author.locator('#total'), 'votes so far').toHaveText('1 vote so far');
    expect(votes(app), 'stored votes').toEqual(['ramen']);

    // WHEN Ben votes again, THEN the author's list follows by itself and the focus stays on Ada's Remove
    await ben.reload();
    await vote(ben, 'Salad corner');
    await results(ben, ['0% 0', '50% 1', '50% 1'], ['Salad corner']);
    await nextTotals(author);
    await expect(rows, 'all votes').toHaveText([/^Salad corner/, /^Ramen bar/]);
    await expect(rows.last().getByRole('button', { name: 'Remove' }), 'Remove of the same vote').toBeFocused();

    // WHEN Cleo votes while the question stands in Ben's row, THEN no row moves
    const cleo = await app.visitor('cleo', phone);
    await vote(cleo, 'Pizza place');
    await results(cleo, ['33% 1', '33% 1', '33% 1'], ['Pizza place']);
    await author.clock.fastForward(2_500);
    await top.click();
    const read = author.waitForResponse(/_stats/);
    await author.clock.fastForward(3_500);
    await read;
    await author.evaluate(async () => (await window.bp.state()).col('votes').list({ all: true }));
    await expect(rows, 'all votes').toHaveText([/^Salad corner.+Sure\?$/, /^Ramen bar/]);

    // WHEN the author removes Ben's vote while an older list that still holds it is on its way, THEN it does not come back
    const removed = Promise.withResolvers();
    await author.route(/scope=all/, async (route) => { const response = await route.fetch(); await removed.promise; await route.fulfill({ response }); });
    const asked = author.waitForRequest(/scope=all/), older = author.waitForResponse(/scope=all/);
    await nextTotals(author);
    await asked;
    await removeRow(author, rows.first());
    await expect(rows, 'votes left').toHaveText([/^Ramen bar/]);
    removed.resolve();
    await (await older).finished();
    expect((await rows.allInnerTexts()).map((text) => text.split('\n')[0]), 'votes after the older list').toEqual(['Ramen bar']);
    await nextTotals(author);
    await expect(rows, 'all votes').toHaveText([/^Pizza place/, /^Ramen bar/]);
    expect(votes(app), 'stored votes').toEqual(['ramen', 'pizza']);
});

test('Vote asks for a choice, the focus follows the view, a double press never reaches the next button', async ({ app }) => {
    const page = await app.open({ width: 375, now: Date.now() });
    await ready(page, '0 votes so far');
    const error = page.locator('.err'), heading = page.locator('#res-h'), salad = page.getByLabel('Salad corner');
    const press = (name, next, focused) => pressTwice(page, button(page, name), button(page, next).waitFor()
        .then(() => expect(focused, `focus after ${name}`).toBeFocused()));

    // WHEN Vote is pressed without a choice, THEN one line asks for it, until the view changes or a choice is made
    await button(page, 'Vote').click();
    await expect(error, 'error under the buttons').toHaveText('Pick one first.');
    await app.shot('375-light-error');
    await button(page, 'View results').click();
    await expect(heading, 'results').toBeFocused();
    await press('Back to vote', 'Vote', page.getByLabel('Pizza place'));
    await expect(error, 'error in the choices').toHaveCount(0);
    await button(page, 'Vote').click();
    await expect(error, 'error under the buttons').toHaveText('Pick one first.');
    await salad.check();
    await expect(error, 'error after a choice').toHaveCount(0);

    // WHEN the page is opened again before he votes, THEN his choice is still picked
    await page.reload();
    await ready(page, '0 votes so far');
    await expect(salad, 'choice after a reload').toBeChecked();

    // WHEN he votes, wants to change it and cancels, each with a double press, THEN every view stays and his vote too
    await press('Vote', 'Change vote', heading);
    await press('Change vote', 'Cancel', salad);
    await press('Cancel', 'Remove vote', heading);
    await results(page, ['0% 0', '0% 0', 'Top pick 100% 1'], ['Salad corner']);
    expect(votes(app), 'stored votes').toEqual(['salad']);

    // WHEN he changes it in another tab, which reads his vote late, THEN that tab says so, and this one shows the new vote as his
    const otherTab = await page.context().newPage();
    const late = Promise.withResolvers();
    await otherTab.route(/votes\/me/, async (route) => { await late.promise; await route.continue(); });
    await otherTab.goto(page.url());
    await expect(otherTab.locator('#total'), 'line under the buttons').toHaveText('Loading...', { useInnerText: true });
    late.resolve();
    await button(otherTab, 'Change vote').click();
    await vote(otherTab, 'Pizza place', 'Save my vote');
    await expect(page.locator('#res .mine .txt'), 'own vote').toHaveText(['Pizza place']);
    await nextTotals(page);
    await results(page, ['Top pick 100% 1', '0% 0', '0% 0'], ['Pizza place']);

    // WHEN he takes his vote back here, THEN the poll is empty again, at once and in the other tab too
    await button(page, 'Remove vote').click();
    await expect(page.locator('#status'), 'notice').toHaveText('Your vote is removed.');
    expect(await page.locator('#total').textContent(), 'votes so far, right after').toBe('0 votes so far');
    await expect(button(otherTab, 'Vote'), 'the other tab can vote again').toBeEnabled();
    expect(votes(app), 'stored votes').toEqual([]);
});

test('works inside a frame on another page; a copy that cannot save says so and promises no vote', async ({ app }) => {
    const framed = await app.open({ width: 375, framed: true }), poll = framed.frameLocator('iframe');
    await ready(poll, '0 votes so far');
    await app.shot('375-light-framed');
    await vote(poll, 'Salad corner');
    // This narrow there is no room for "Top pick".
    await results(poll, ['0% 0', '0% 0', '100% 1'], ['Salad corner']);

    const page = await app.visitor('ben', { width: 375 });
    await ready(page, '1 vote so far');
    const fails = (times) => page.route('**/_bp/state/v1', (route) => (times-- > 0 ? route.fulfill({ status: 503 }) : route.fallback())).then(() => page.reload());
    app.expectError(/status of 503/);
    await fails(1);
    await ready(page, '1 vote so far');
    await fails(2);
    await expect(page.locator('#note'), 'short failure').toHaveText('Voting is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await expect(page.locator('#note'), 'no saving at all').toHaveText('This copy does not collect votes.');
    await expect(page.locator('.lead'), 'question').toHaveText('Where should we go for lunch on Friday?', { useInnerText: true });
    await expect(page.locator('#poll'), 'poll').toBeHidden();
});
