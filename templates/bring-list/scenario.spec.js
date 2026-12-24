import { expect, matrix, test } from '../../tests/fixtures.js';

const ITEMS = ['Salad', 'Bread', 'Drinks', 'Fruit', 'Dessert', 'Plates and cups'];
// `page` below is a page or the frame around it: both find elements the same way.
const name = (page) => page.getByLabel('Your name');
const other = (page) => page.getByLabel("Something else you'll bring");
const fields = (page) => page.locator('input').evaluateAll((all) => all.map((field) => field.value));
const button = (page, label) => page.getByRole('button', { name: label, exact: true });
const bring = (page, item) => button(page, `I'll bring it: ${item}`);
const takeBack = (page, item) => button(page, `Remove my entry: ${item}`);
const saved = (app) => app.entries('items').map(({ value }) => `${value.item}: ${value.name}`);
// Every button stays disabled until the list can be saved, so "enabled" means the page is ready.
const ready = (page) => expect(button(page, 'Add'), 'page is ready').toBeEnabled();
// The page reads the totals every 5 seconds: moves its clock on to the next reading and waits for that.
const nextTotals = (page) => Promise.all([page.waitForResponse(/_stats/), page.clock.fastForward(7_000)]);
// Remove asks first: the second press counts half a second later.
async function removeRow(page, row) {
    await row.getByRole('button', { name: /^Remove/ }).click();
    await page.clock.fastForward(500);
    await row.getByRole('button', { name: /^Sure\? Remove/ }).click();
}
// The whole list: who brings the wanted things (all others are still free), then the things visitors added.
async function list(page, wanted, added = []) {
    const rows = ITEMS.map((item) => `${item}${wanted[item] ?? ''}`);
    await expect(page.locator('#wanted .body'), 'what we need').toHaveText(rows, { useInnerText: true });
    await expect(page.locator('#wanted .free .what'), 'still needed').toHaveCount(ITEMS.length - Object.keys(wanted).length);
    await expect(page.locator('#extra .body'), 'something else').toHaveText(added, { useInnerText: true });
}

const byTouch = { type: (field, text) => field.fill(text), press: (control) => control.tap() };
// The trial waits until a row that has just changed takes a press again.
const byKeyboard = { type: (field, text) => field.pressSequentially(text), press: (control) => control.click({ trial: true }).then(() => control.press('Enter')) };

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: bring, take back, bring again, add your own, all kept after a reload`, async ({ app }) => {
        // GIVEN a list nobody has touched
        const page = await app.open({ width, theme });
        await ready(page);
        await list(page, {});
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor brings bread, takes it back and brings it again
        await act.type(name(page), 'Ada');
        await act.press(bring(page, 'Bread'));
        await expect(page.locator('#status'), 'notice').toHaveText('Thanks, Ada! On the list: Bread.');
        await expect(takeBack(page, 'Bread'), 'the pressed button').toBeFocused();
        await expect(page.locator('.fly'), '+1 over the picture').toHaveCount(0);
        await app.shot(`${width}-${theme}-done`);
        await act.press(takeBack(page, 'Bread'));
        await list(page, {});
        await act.press(bring(page, 'Bread'));
        await list(page, { Bread: '1 bringing Ada (you)' });

        // WHEN they add a thing of their own, THEN all of it is there after a reload, the name too
        await act.type(other(page), 'A guitar');
        await act.press(button(page, 'Add'));
        await expect(other(page), 'field for something else').toHaveValue('');
        await page.reload();
        await list(page, { Bread: '1 bringing Ada (you)' }, ['A guitar Ada (you)']);
        expect(await fields(page), 'name, field for something else').toEqual(['Ada', '']);
        expect(saved(app), 'stored entries').toEqual(['Bread: Ada', 'A guitar: Ada']);

        // WHEN they remove their own thing, THEN its row is gone and the keyboard goes on at the title above: a second Enter adds nothing
        await act.press(takeBack(page, 'A guitar'));
        await list(page, { Bread: '1 bringing Ada (you)' });
        await expect(page.locator('#else-h'), 'title above').toBeFocused();
    });
}

test('two visitors share one list, the author removes an entry, markup stays plain text for everybody', async ({ app }) => {
    // GIVEN Ada brings bread, pressing twice, and ice, reloading in the middle of the save and adding it once more
    const phone = { width: 375, theme: 'light', now: new Date() };
    const ada = await app.visitor('ada', phone);
    await name(ada).fill('Ada');
    const { x, y } = await bring(ada, 'Bread').boundingBox();
    await bring(ada, 'Bread').click();
    await expect(takeBack(ada, 'Bread'), 'bread is saved').toBeEnabled();
    await ada.mouse.click(x + 20, y + 20);
    await other(ada).fill('Ice');
    await ada.route('**/_bp/state/v1/items/*', (route) => route.fetch().then(() => ada.reload()), { times: 1 });
    await button(ada, 'Add').click();
    await button(ada, 'Add').click();
    await expect(ada.locator('#other-form + .err'), 'error under the field').toHaveText('You already bring Ice.');
    await list(ada, { Bread: '1 bringing Ada (you)' }, ['Ice Ada (you)']);

    // WHEN Ben opens the page, THEN Ada's things are there, without Remove, and nothing of the author's
    const ben = await app.visitor('ben', phone);
    await list(ben, { Bread: '1 bringing Ada' }, ['Ice Ada']);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN Ben brings salad and bread too and takes the bread back, THEN Ada's bread stays, and she sees it all without a reload
    await name(ben).fill('Ben');
    for (const item of ['Salad', 'Bread']) {
        await bring(ben, item).click();
        await expect(takeBack(ben, item), `${item} is saved`).toBeEnabled();
    }
    await list(ben, { Salad: '1 bringing Ben (you)', Bread: '2 bringing Ada Ben (you)' }, ['Ice Ada']);
    await takeBack(ben, 'Bread').click();
    await list(ben, { Salad: '1 bringing Ben (you)', Bread: '1 bringing Ada' }, ['Ice Ada']);
    await ada.clock.fastForward('00:10');
    await list(ada, { Salad: '1 bringing Ben', Bread: '1 bringing Ada (you)' }, ['Ice Ada (you)']);

    // WHEN the author opens the page, THEN every entry is listed, the oldest first
    const author = await app.owner(phone);
    const rows = author.locator('#owner-list li');
    const row = (entry) => new RegExp(`^${entry}visitor \\w{6} · .+Remove$`);
    await expect(rows, 'all entries').toHaveText([row('Bread · Ada'), row('Ice · Ada'), row('Salad · Ben')]);
    await app.shot('375-light-author');

    // WHEN the author presses Remove of the ice twice, quickly, THEN it only asks, and the question goes away again
    await button(author, 'Remove: Ice').dblclick();
    await expect(button(author, 'Sure? Remove: Ice'), 'button after a double press').toHaveText('Sure?');
    await author.clock.fastForward(4_000);
    await expect(button(author, 'Remove: Ice'), 'button after 4 seconds').toHaveText('Remove');

    // WHEN the author confirms without a connection, THEN the reason stands in the row that was pressed
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.context().setOffline(true);
    await removeRow(author, rows.nth(1));
    await expect(rows.nth(1).getByText("Couldn't reach BrewPage. Check your connection and try again."), 'reason in the row').toBeInViewport({ ratio: 1 });
    await author.context().setOffline(false);

    // WHEN the author confirms again half a second after the first press, THEN exactly the ice goes
    await removeRow(author, rows.nth(1));
    await expect(author.locator('#status', { hasText: /^Removed\.$/ }), 'notice').toBeInViewport({ ratio: 1 });
    await expect(button(author, 'Remove: Salad'), 'the next Remove').toBeFocused();
    await list(author, { Salad: '1 bringing Ben', Bread: '1 bringing Ada' });

    // WHEN Ada adds markup under a new name, THEN everybody reads it as typed, the author without a reload. Run as markup, the missing image would end the test.
    const [who, thing] = ['<b>Ada</b>', '<img src="x"> &amp; ice'];
    await name(ada).fill(who);
    await other(ada).fill(thing);
    await button(ada, 'Add').click();
    await list(ada, { Salad: '1 bringing Ben', Bread: '1 bringing Ada (you)' }, [`${thing} ${who} (you)`]);
    await Promise.all([ben.reload(), nextTotals(author)]);
    await list(ben, { Salad: '1 bringing Ben (you)', Bread: '1 bringing Ada' }, [`${thing} ${who}`]);
    await expect(rows, 'all entries').toHaveText([row('Bread · Ada'), row('Salad · Ben'), row(`${thing} · ${who}`)]);

    // GIVEN a hundred more things, WHEN Ada adds a last one, THEN it is hers, also after a reload
    await ben.evaluate(async () => {
        const items = (await bp.state()).col('items');
        for (let i = 0; i < 100; i += 1) await items.add({ item: `Cake ${i}`, name: 'Ben' });
    });
    await other(ada).fill('Candles');
    await button(ada, 'Add').click();
    await expect(takeBack(ada, 'Candles'), 'own candles').toBeEnabled();
    await ada.reload();

    // WHEN she removes it far down the page, THEN the page stays there and the row above has the focus
    await takeBack(ada, 'Candles').click();
    await expect(ada.locator('#extra li:focus', { hasText: /^Cake 99/ }), 'the row above').toBeInViewport({ ratio: 1 });
});

test('says what is missing, and why a thing is not saved', async ({ app }) => {
    // WHEN the visitor has no name yet or adds nothing, THEN the page asks for it beside the button
    const page = await app.open({ width: 375 });
    const error = page.locator('.err');
    await bring(page, 'Salad').click();
    await expect(page.locator('#who + .err'), 'error at the name').toHaveText('Add your name first.');
    await expect(name(page), 'name').toBeFocused();
    await app.shot('375-light-error');
    await name(page).fill('Ada');
    await button(page, 'Add').click();
    await expect(error, 'error under the field').toHaveText("Type what you'll bring first.");
    await other(page).fill('A'.repeat(60));
    await expect(page.locator('#other-form + .err'), 'error at the limit, below the row').toHaveText('This field is full: 60 characters fit.');

    // WHEN they type a thing we need, THEN a reload keeps it with the name, and it counts in its own row, once, also from a tab opened before that
    await other(page).fill('salad');
    await page.reload();
    await ready(page);
    expect(await fields(page), 'typed text').toEqual(['Ada', 'salad']);
    const second = await page.context().newPage();
    await second.goto(page.url());
    await ready(second);
    await button(page, 'Add').click();
    await list(page, { Salad: '1 bringing Ada (you)' });
    await name(second).fill('Ada');
    await other(second).fill('SALAD');
    await button(second, 'Add').click();
    await expect(second.locator('#other-form + .err'), 'error under the field').toHaveText('You already bring Salad.');
    expect(await second.locator('#wanted .free').count(), 'still needed, by the numbers').toBe(5);

    // WHEN the server has no room, THEN the row says why in its words. The local server never refuses, so the test does.
    await page.route('**/_bp/state/v1/items/*', (route) => route.fulfill({ status: 413, json: { status: 413, code: 'STATE_QUOTA', message: 'There is no room.' } }), { times: 1 });
    app.expectError(/status of 413/);
    await bring(page, 'Plates and cups').click();
    await expect(error, 'error in the row').toHaveText('There is no room.');
    expect(saved(app), 'stored entries').toEqual(['Salad: Ada']);
});

test('a copy that cannot save shows the list and says why nothing can be picked', async ({ app }) => {
    const page = await app.open({ width: 375 });
    // WHEN saving fails once, THEN the page works; twice, it says when to come back; on a copy that never saves, only that
    const fails = (times) => page.route('**/_bp/state/v1', (route) => (times-- > 0 ? route.fulfill({ status: 503 }) : route.fallback())).then(() => page.reload());
    app.expectError(/status of 503/);
    await fails(1);
    await ready(page);
    await fails(2);
    await expect(page.locator('#note'), 'short failure').toHaveText('Picking things is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await expect(page.locator('#lead, #note'), 'no saving at all').toHaveText(['Here is what we need for the picnic.', 'This copy does not save who brings what.']);
    await expect(page.locator('#wanted .body'), 'what we need').toHaveText(ITEMS, { useInnerText: true });
    await expect(page.getByRole('button'), 'buttons').toHaveCount(0);
});

// The page as BrewPage demonstrates it: in a frame, with the list of demo.json.
test.describe('with the settings of demo.json', () => {
    test.use({ demo: true });
    test('visitors see how many bring a thing but not who, the author sees it all', async ({ app }) => {
        const author = await app.owner({ width: 375 });
        await expect.poll(() => author.locator('#owner-h, #owner-status').evaluateAll(([title, line]) => (title.scrollIntoView({ block: 'end' }), line.getBoundingClientRect().top >= title.getBoundingClientRect().bottom && line.textContent)), 'line of the empty list, below the title').toBe('Nothing on the list yet.');
        const ada = (await app.open({ width: 375, framed: true })).frameLocator('iframe');
        await ready(ada);
        await app.shot('375-light-framed');
        await name(ada).fill('Ada');
        await bring(ada, 'Bread').click();
        await list(ada, { Bread: '1 bringing Ada (you)' });
        await list(await app.visitor('ben'), { Bread: '1 bringing' });
        await expect((await app.owner()).locator('#owner-list b'), 'all entries').toHaveText('Bread · Ada');
    });
});
