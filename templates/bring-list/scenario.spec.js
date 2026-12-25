import { expect, matrix, test } from '../../tests/fixtures.js';

const PHONE = { width: 375 };
const SAVE = '**/_bp/state/v1/items/*';
const ITEMS = ['Salad', 'Bread', 'Drinks', 'Fruit', 'Dessert', 'Plates and cups'];

// `page` below is a page or the frame around it: both find elements the same way.
const name = (page) => page.getByLabel('Your name');
const other = (page) => page.getByLabel("Something else you'll bring");
const button = (page, label) => page.getByRole('button', { name: label, exact: true });
const bring = (page, item) => button(page, `I'll bring it: ${item}`);
const takeBack = (page, item) => button(page, `Remove my entry: ${item}`);
const saved = (app) => app.entries('items').map(({ value }) => `${value.item}: ${value.name}`);
// Every button stays disabled until the list can be saved, so "enabled" means the page is ready.
const ready = (page) => expect(button(page, 'Add'), 'page is ready').toBeEnabled();

// The whole list: who brings the wanted things (all others are still free), then the things visitors added.
async function list(page, wanted, added = []) {
    const rows = ITEMS.map((item) => `${item}${wanted[item] ?? ''}`);
    await expect(page.locator('#wanted .body'), 'what we need').toHaveText(rows, { useInnerText: true });
    await expect(page.locator('#wanted .free .what'), 'still needed').toHaveCount(ITEMS.length - Object.keys(wanted).length);
    await expect(page.locator('#extra .body'), 'something else').toHaveText(added, { useInnerText: true });
}

async function add(page, thing) {
    await other(page).fill(thing);
    await button(page, 'Add').click();
}

const byTouch = { type: (field, text) => field.fill(text), press: (control) => control.tap() };
const byKeyboard = { type: (field, text) => field.pressSequentially(text), press: (control) => control.press('Enter') };

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: bring a thing from the list and one of your own, both kept after a reload`, async ({ app }) => {
        // GIVEN a list nobody has touched
        const page = await app.open({ width, theme });
        await ready(page);
        await list(page, {});
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor brings bread, THEN the page thanks and offers to take it back
        await act.type(name(page), 'Ada');
        await act.press(bring(page, 'Bread'));
        await expect(page.locator('#status'), 'notice').toHaveText('Thanks, Ada! On the list: Bread.');
        await expect(takeBack(page, 'Bread'), 'the pressed button').toBeFocused();
        await expect(page.locator('.fly'), '+1 over the picture').toHaveCount(0);
        await app.shot(`${width}-${theme}-done`);

        // WHEN they add a thing of their own, THEN all of it is there after a reload, the name too
        await act.type(other(page), 'A guitar');
        await act.press(button(page, 'Add'));
        await expect(other(page), 'field for something else').toHaveValue('');
        await page.reload();
        await list(page, { Bread: '1 bringing Ada (you)' }, ['A guitar Ada (you)']);
        await expect(name(page), 'name').toHaveValue('Ada');
        expect(saved(app), 'stored entries').toEqual(['Bread: Ada', 'A guitar: Ada']);
    });
}

test('two visitors share one list, the author removes an entry, markup stays plain text for everybody', async ({ app }) => {
    // GIVEN Ada brings bread; her second quick press meets the Remove that has just appeared there and takes nothing back
    const phone = { ...PHONE, now: Date.now() }, ada = await app.visitor('ada', phone);
    await name(ada).fill('Ada');
    await bring(ada, 'Bread').click();
    await expect(takeBack(ada, 'Bread'), 'bread is saved').toBeEnabled();
    await takeBack(ada, 'Bread').click({ force: true });

    // WHEN she adds ice, reloads in the middle of the save and adds it once more, THEN it is on the list once
    await app.hold(ada, SAVE, { method: 'PUT', times: 1, answer: true });
    await add(ada, 'Ice');
    await expect.poll(() => saved(app), 'stored entries').toEqual(['Bread: Ada', 'Ice: Ada']);
    await ada.reload();
    await button(ada, 'Add').click();
    await expect(ada.locator('.err'), 'error under the field').toHaveText('You already bring Ice.');
    await list(ada, { Bread: '1 bringing Ada (you)' }, ['Ice Ada (you)']);

    // WHEN Ben opens the page, THEN Ada's things are there, without Remove, and nothing of the author's
    const ben = await app.visitor('ben', phone);
    await list(ben, { Bread: '1 bringing Ada' }, ['Ice Ada']);
    await expect(ben.getByRole('button', { name: /^Remove/ }), "Remove of somebody else's things").toHaveCount(0);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN Ben brings salad and bread too and takes the bread back, THEN Ada's bread stays, and she sees it all without a reload
    await name(ben).fill('Ben');
    await bring(ben, 'Salad').click();
    await bring(ben, 'Bread').click();
    await list(ben, { Salad: '1 bringing Ben (you)', Bread: '2 bringing Ada Ben (you)' }, ['Ice Ada']);
    await takeBack(ben, 'Bread').click();
    await list(ben, { Salad: '1 bringing Ben (you)', Bread: '1 bringing Ada' }, ['Ice Ada']);
    await ada.clock.fastForward(7_000);
    await list(ada, { Salad: '1 bringing Ben', Bread: '1 bringing Ada (you)' }, ['Ice Ada (you)']);

    // WHEN the author opens the page, THEN every entry is listed, the oldest first
    const author = await app.owner(phone), rows = author.locator('#owner-list li');
    const row = (entry) => new RegExp(`^${entry}visitor \\w{6} · .+Remove$`);
    await expect(rows, 'all entries').toHaveText([row('Bread · Ada'), row('Ice · Ada'), row('Salad · Ben')]);
    await app.shot('375-light-author');

    // WHEN the author removes the ice, after a slip and a lost connection, THEN exactly the ice goes, from the list too
    await app.nearlyRemoveRow(author, rows.nth(1));
    await app.removeRow(author, rows.nth(1));
    await expect(author.locator('#status', { hasText: /^Removed\.$/ }), 'notice').toBeInViewport({ ratio: 1 });
    await expect(button(author, 'Remove: Salad'), 'the next Remove').toBeFocused();
    await expect(rows, 'entries left').toHaveText([row('Bread · Ada'), row('Salad · Ben')]);
    await list(author, { Salad: '1 bringing Ben', Bread: '1 bringing Ada' });

    // WHEN Ada adds markup under a new name, THEN everybody reads it as typed. Run as markup, the missing image would end the test.
    const [who, thing] = ['<b>Ada</b>', '<img src="x"> &amp; ice'];
    await name(ada).fill(who);
    await add(ada, thing);
    await list(ada, { Salad: '1 bringing Ben', Bread: '1 bringing Ada (you)' }, [`${thing} ${who} (you)`]);
    await ben.reload();
    await list(ben, { Salad: '1 bringing Ben (you)', Bread: '1 bringing Ada' }, [`${thing} ${who}`]);
    await author.clock.fastForward(7_000);
    await expect(rows, 'all entries, without a reload').toHaveText([row('Bread · Ada'), row('Salad · Ben'), row(`${thing} · ${who}`)]);
});

test('says what is missing and why a thing is not saved; a copy that cannot save only shows the list', async ({ app }) => {
    // WHEN the visitor has no name yet or adds nothing, THEN the page asks for it
    const page = await app.open(PHONE), error = page.locator('.err'), note = page.locator('#note');
    await bring(page, 'Salad').click();
    await expect(error, 'error at the name').toHaveText('Add your name first.');
    await expect(name(page), 'name').toBeFocused();
    await app.shot('375-light-error');
    await name(page).fill('Ada');
    await button(page, 'Add').click();
    await expect(error, 'error under the field').toHaveText("Type what you'll bring first.");

    // WHEN they type a thing we need, THEN a reload keeps it with the name, and it counts in its own row
    await other(page).fill('salad');
    await page.reload();
    await ready(page);
    await expect(name(page), 'name').toHaveValue('Ada');
    await expect(other(page), 'text not sent yet').toHaveValue('salad');
    const tab = await app.tab(page);
    await ready(tab);
    await button(page, 'Add').click();
    await list(page, { Salad: '1 bringing Ada (you)' });

    // WHEN they add it again in a tab opened before that, THEN it still counts once
    await name(tab).fill('Ada');
    await add(tab, 'SALAD');
    await expect(tab.locator('.err'), 'error under the field').toHaveText('You already bring Salad.');
    await list(tab, { Salad: '1 bringing Ada (you)' });

    // WHEN the server has no room, THEN the page says why, the row stays free and the typed thing stays in its field
    for (const refused of [() => bring(page, 'Fruit').click(), () => add(page, 'A guitar')]) {
        await app.refuse(page, SAVE, { method: 'PUT', status: 413, json: { code: 'STATE_QUOTA', message: 'There is no room.' } });
        await refused();
        await expect(error, 'error beside the button').toHaveText('There is no room.');
        await list(page, { Salad: '1 bringing Ada (you)' });
    }
    await expect(other(page), 'the refused thing').toHaveValue('A guitar');

    // WHEN there is room again and they remove the thing after all, THEN it is gone and the keyboard goes on at the title above
    await button(page, 'Add').click();
    await list(page, { Salad: '1 bringing Ada (you)' }, ['A guitar Ada (you)']);
    await takeBack(page, 'A guitar').click();
    await list(page, { Salad: '1 bringing Ada (you)' });
    await expect(page.locator('#else-h'), 'title above').toBeFocused();
    expect(saved(app), 'stored entries').toEqual(['Salad: Ada']);

    // WHEN saving fails once, THEN the page works; for longer, it says when to come back; on a copy that never saves, only that
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await ready(page);
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await expect(note, 'short failure').toHaveText('Picking things is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await expect(note, 'no saving at all').toHaveText('This copy does not save who brings what.');
    await expect(page.locator('#lead'), 'line under the title').toHaveText('Here is what we need for the picnic.');
    await expect(page.locator('#wanted .body'), 'what we need').toHaveText(ITEMS, { useInnerText: true });
    await expect(page.getByRole('button'), 'buttons').toHaveCount(0);
});

// The page as BrewPage demonstrates it: in a frame, with the list of demo.json.
test.describe('with the settings of demo.json', () => {
    test.use({ demo: true });
    test('visitors see how many bring a thing but not who, the author sees it all', async ({ app }) => {
        const author = await app.owner(PHONE), ada = (await app.open({ ...PHONE, framed: true })).frameLocator('iframe');
        await expect(author.locator('#owner-status'), 'empty list').toHaveText('Nothing on the list yet.');
        await ready(ada);
        await app.shot('375-light-framed');
        await name(ada).fill('Ada');
        await bring(ada, 'Bread').click();
        await list(ada, { Bread: '1 bringing Ada (you)' });
        await list(await app.visitor('ben', PHONE), { Bread: '1 bringing' });
        await author.reload();
        await expect(author.locator('#owner-list b'), 'all entries').toHaveText('Bread · Ada');
    });
});
