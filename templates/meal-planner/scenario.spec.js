import { expect, matrix, test } from '../../tests/fixtures.js';

const PHONE = { width: 375 };
const LATER = 'Sharing is not available right now. Reload the page or try again later. Until then your week is kept in this browser.';
const WAITS = 'Not saved yet. Keep this page open, your changes are sent again soon.';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const item = (page, name) => page.getByRole('checkbox', { name });
const more = (page) => page.getByLabel('Add something else');
const dinners = (page) => page.locator('.dinner .nm');
const line = (page, text) => expect(page.locator('#saved'), 'line about saving').toHaveText(text);
const allSaved = (page) => line(page, 'All saved.');
// Whose week it is: the page says so only after it has seen that there are others.
const TOGETHER = 'Everybody who sees this week can change it.', ALONE = 'You see only your own week here.';
const whose = (page, words) => expect(page.getByText(/Everybody who sees|only your own/).filter({ visible: true }), 'whose week it is').toHaveText(words);
// Every control stays disabled until the saved week is read, so "enabled" means the page is ready.
const ready = (page) => expect(button(page, 'One person more'), 'page is ready').toBeEnabled();
// What is stored per visitor: only their own changes, without the numbers that order them.
const cellNow = ([cell, [, now]]) => `${cell.replace(/^x\..+/, 'added')} ${now}`;
const saved = (app) => app.entries('week').map(({ value }) => Object.entries(value.c).map(cellNow).sort());

// The dinners from Monday on, all later evenings are still free.
const week = (page, names) => expect(dinners(page), 'dinners of the week').toHaveText([...names, ...Array(7 - names.length).fill('Pick a dinner')]);
// The whole shopping list as it reads on screen, one text per aisle, then the names that are ticked.
async function list(page, aisles, ticked) {
    await expect(page.locator('.aisle'), 'shopping list by aisle').toHaveText(aisles, { useInnerText: true });
    await expect(page.locator('.row').filter({ has: page.locator(':checked') }).locator('.nm'), 'ticked').toHaveText(ticked);
}

// A narrow page shows either the week or the list, a wide one both.
const showList = (page) => page.getByRole('button', { name: /^Shopping list/ }).click();
const byMouse = { press: (control) => control.click() };
const byTouch = { press: (control) => control.tap(), tick: (box) => box.tap(), showList };
const byKeyboard = { press: (control) => control.press('Enter'), tick: (box) => box.press('Space'), showList: () => {} };

async function pick(page, day, dish, act = byMouse) {
    await act.press(page.getByRole('button', { name: `${day}: ` }));
    const dishes = page.getByRole('group', { name: `Dinner for ${day}` });
    await expect(dishes, 'opened dishes').toBeInViewport({ ratio: 1 });
    await act.press(dishes.getByRole('button', { name: dish }));
}
const picked = (page, day, dish) => pick(page, day, dish).then(() => allSaved(page));

async function add(page, what, act = byMouse) {
    await more(page).fill(what);
    await act.press(button(page, 'Add'));
}

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: two dinners add up into one list, all kept after a reload`, async ({ app }) => {
        const page = await app.open({ width, theme });
        await ready(page);
        await week(page, []);
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor picks two dinners that both need onions and tomatoes, THEN each stands once in the list with the sum, and a tick counts
        await pick(page, 'Monday', 'Tomato pasta', act);
        await pick(page, 'Tuesday', 'Lentil soup', act);
        await act.showList(page);
        const forTwo = 'FRUIT AND VEGETABLES Basil 1 bunch Carrots 3 Onions 3 Tomatoes 600 g';
        await list(page, [forTwo, 'CUPBOARD Lentils 200 g Pasta 200 g', 'BAKERY Bread 1 loaf'], []);
        await act.tick(item(page, 'Onions'));
        await expect(page.locator('#count'), 'count').toHaveText('1 of 7 in the basket');
        await allSaved(page);
        await expect(page.locator('.fly'), 'marks over the counts').toHaveCount(0);
        await app.shot(`${width}-${theme}-done`);

        // WHEN two more people come and oil is added by a double press, THEN the amounts double, the ticked onions are open again, also after a reload
        for (let i = 0; i < 2; i += 1) await act.press(button(page, 'One person more'));
        await add(page, 'Olive oil', act);
        await page.keyboard.press('Enter');
        await allSaved(page);
        await expect(page.locator('#status'), 'notice').toHaveText('Saved: Olive oil.');
        await page.reload();
        await week(page, ['Tomato pasta', 'Lentil soup']);
        const forFour = 'FRUIT AND VEGETABLES Basil 2 bunches Carrots 6 Onions 3 more of 6 Tomatoes 1.2 kg';
        await list(page, [forFour,'CUPBOARD Lentils 400 g Pasta 400 g', 'BAKERY Bread 2 loaves', 'ALSO Olive oil ×'], []);
        expect(saved(app), 'stored changes').toEqual([['added Olive oil', 'd.0 r1', 'd.1 r2', 'p 4', 't.onions|pcs 3']]);
    });
}

test('two visitors change one week, the author removes the changes of one', async ({ app }) => {
    // GIVEN Ada's two dinners, no word about others while she is the only one, and Ben, who sees them and reads that the week is everybody's;
    // from here on his page hears of no change until it saves one
    const ada = await app.visitor('ada'), author = await app.owner({ ...PHONE, now: Date.now() }), rows = author.locator('#owner-list li');
    await picked(ada, 'Monday', 'Tomato pasta');
    await picked(ada, 'Tuesday', 'Lentil soup');
    await whose(ada, []);
    const ben = await app.visitor('ben');
    await week(ben, ['Tomato pasta', 'Lentil soup']);
    await whose(ben, [TOGETHER]);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await app.hold(ben, /_stats/);

    // WHEN both tick at the same moment and Ben adds something, THEN nothing is lost and markup is plain text
    await Promise.all([item(ada, 'Onions').check(), item(ben, 'Tomatoes').check()]);
    await add(ben, '<b>Ice</b> &amp; tea');
    await Promise.all([allSaved(ada), allSaved(ben)]);
    // WHEN Ada changes Monday twice and Ben, who has not heard of it, picks another dinner for it, THEN his later choice counts for both
    for (const dish of ['Egg fried rice', 'Tomato pasta']) await picked(ada, 'Monday', dish);
    await picked(ben, 'Monday', 'Fish with greens');
    await ada.reload();
    await week(ada, ['Fish with greens', 'Lentil soup']);
    const vegetables = 'FRUIT AND VEGETABLES Carrots 3 Green beans 250 g Lemon 1 Onions 2 Potatoes 400 g Tomatoes 200 g';
    await list(ada, [vegetables, 'CUPBOARD Lentils 200 g', 'BAKERY Bread 1 loaf', 'FRIDGE Fish 300 g', 'ALSO <b>Ice</b> &amp; tea ×'], ['Onions', 'Tomatoes']);

    // WHEN the author opens the page, THEN each row says what that person changed, typed words first
    await author.reload();
    const row = (changes) => new RegExp(`^${changes}visitor \\w{6} · just nowRemove$`), adas = row('Mon: Tomato pasta, Tue: Lentil soup, 1 tick');
    await expect(rows, 'all entries').toHaveText([adas, row('<b>Ice</b> &amp; tea, Mon: Fish with greens, 1 tick')]);
    await app.shot('375-light-author', author);

    // WHEN Ben's row is removed, after a slip and a lost connection, THEN only his changes go
    await app.nearlyRemoveRow(author, rows.last());
    await app.removeRow(author, rows.last());
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await week(author, ['Tomato pasta', 'Lentil soup']);
    expect(saved(app), 'stored changes').toEqual([['d.0 r1', 'd.1 r2', 't.onions|pcs 3']]);

    // WHEN Ben's entry holds values no page writes, THEN Ada's week and list stay as they were
    const junk = '{"__proto__":[99,"r3"],"d.0":[99,"<b>r3</b>"],"d.1":[99,["r3"]],"d.2":"r3","d.3":["99","r3"],"p":[99,1000],"x.abcdef":[99,{}],"t.onions|pcs":[99,"0"]}';
    await ben.evaluate(async (cells) => (await bp.state()).col('week').set('me', { c: JSON.parse(cells) }), junk);
    await ada.reload();
    await week(ada, ['Tomato pasta', 'Lentil soup']);
    await list(ada, ['FRUIT AND VEGETABLES Basil 1 bunch Carrots 3 Onions 3 Tomatoes 600 g', 'CUPBOARD Lentils 200 g Pasta 200 g', 'BAKERY Bread 1 loaf'], ['Onions']);

    // WHEN Ben is back, THEN the author's list follows by itself and the focus stays on Ada's row
    await picked(ben, 'Saturday', 'Bean tacos');
    await Promise.all([author.waitForResponse(/_stats/), author.clock.fastForward(7_000)]);
    await expect(rows, 'all entries').toHaveText([adas, row('Sat: Bean tacos')]);
    await expect(rows.first().getByRole('button'), 'Remove in the same row').toBeFocused();

    // WHEN Ada takes Thursday, which Ben has not heard of, and he fills the week, THEN hers stays: Lentil soup is on his page, so never one of his
    await picked(ada, 'Thursday', 'Lentil soup');
    await button(ben, 'Fill the week').click();
    await allSaved(ben);
    await ada.reload();
    const any = /^(?!Pick a dinner)/;
    await expect(dinners(ada), 'one week for both').toHaveText(['Tomato pasta', 'Lentil soup', any, 'Lentil soup', any, 'Bean tacos', any]);

    // WHEN Ben starts a new week, THEN he is told whose it is and it is empty for both
    await button(ben.locator('#list-box'), 'New week').click();
    await expect(ben.locator('#ask p'), 'question').toHaveText(
        'Start a new week? This clears the dinners, the ticks and everything added to the list, for everybody who sees this week.');
    await button(ben, 'Yes, new week').click();
    await allSaved(ben);
    await ada.reload();
    await week(ada, []);
});

test('no change is lost: leaving too early, a word not added yet, no connection in two tabs, no room', async ({ app }) => {
    const page = await app.open({ ...PHONE, now: Date.now() }), error = page.locator('.err'), asked = [];
    page.on('dialog', (dialog) => { asked.push(dialog.type()); return dialog.dismiss(); });

    // WHEN a visitor leaves right after a pick, THEN the browser asks first, and after "Stay" the pick is saved
    await pick(page, 'Monday', 'Egg fried rice');
    await page.evaluate(() => location.reload());
    await allSaved(page);
    expect(asked, 'questions of the browser').toEqual(['beforeunload']);

    // WHEN nothing is typed, THEN the page asks for it; a word that is typed but not added is still there after a reload
    await showList(page);
    await button(page, 'Add').click();
    await expect(error, 'error under the field').toHaveText('Write what you need first.');
    await app.shot('375-light-error');
    await more(page).fill('Bin bags');
    await page.reload();
    await expect(more(page), 'word that was not added').toHaveValue('Bin bags');

    // WHEN it is added twice, THEN the page says that it is there, also after the first one is saved; its Remove asks first
    await button(page, 'Add').click();
    await add(page, 'bin bags');
    await allSaved(page);
    await expect(error, 'error under the field').toHaveText('Already in the list: Bin bags.');
    await app.removeRow(page, page.locator('.row', { hasText: 'Bin bags' }));
    await allSaved(page);
    const rice = ['FRUIT AND VEGETABLES Carrots 1', 'CUPBOARD Rice 200 g', 'FRIDGE Eggs 3 Peas 150 g'];
    await list(page, rice, []);

    // WHEN the connection is lost in two tabs, THEN both say so and save by themselves once it is back
    const tab = await app.tab(page);
    await ready(tab);
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await page.context().setOffline(true);
    await item(page, 'Eggs').check();
    await pick(tab, 'Tuesday', 'Pancake supper');
    for (const each of [page, tab]) await line(each, WAITS);
    await page.context().setOffline(false);
    for (const each of [page, tab]) await allSaved(each);
    expect(saved(app), 'stored changes').toEqual([['d.0 r5', 'd.1 r8', 't.eggs|pcs 3']]);
    await picked(tab, 'Tuesday', 'Take it off the week');
    await tab.close();

    // WHEN there is no room for a new item, THEN it leaves the list. The refusal is given here: a real one takes a very long list.
    await app.refuse(page, '**/week/me', { method: 'PUT', status: 413, json: { code: 'STATE_TOO_LARGE', message: 'This is too big.' } });
    await add(page, 'Olive oil');
    await expect(error, 'error under the field').toHaveText('The list is full. Remove something to add more.');
    await list(page, rice, ['Eggs']);
    expect(saved(app), 'stored changes').toEqual([['d.0 r5', 't.eggs|pcs 3']]);
});

test('without Page data the page keeps the week in this browser and saves it once sharing is back', async ({ app }) => {
    // GIVEN a Wednesday, two minutes before midnight, a saved dinner of Ada, which Ben takes off, one of his, and a copy that cannot save
    const page = await app.open({ now: new Date('2026-05-13T23:58:00Z') }), note = page.locator('#note'), today = page.locator('.today b');
    await picked(page, 'Tuesday', 'Lentil soup');
    const ben = await app.visitor('ben'), tab = await app.tab(page), top = page.locator('#week-box');
    for (const [day, dish] of [['Tuesday', 'Take it off the week'], ['Thursday', 'Fish with greens']]) await picked(ben, day, dish);
    for (const each of [page, tab]) await app.withoutPageData(each);
    await expect(note, 'no saving at all').toHaveText('Your week stays in this browser only.');

    // WHEN Ada picks one dinner and fills the week, THEN hers stays, the others are all different, and a reload keeps them
    await pick(page, 'Monday', 'Pancake supper');
    await button(page, 'Fill the week').click();
    await expect(page.locator('.dinner.empty'), 'free evenings').toHaveCount(0);
    const filled = await dinners(page).allInnerTexts();
    expect([filled[0], new Set(filled).size], 'own choice, different dishes').toEqual(['Pancake supper', 7]);
    await page.reload();
    await expect(dinners(page), 'week after a reload').toHaveText(filled);

    // WHEN the week changes in the other tab, THEN it changes here too, so the next save here keeps it
    await pick(tab, 'Sunday', 'Pancake supper');
    await expect(dinners(page).nth(6), 'dinner on Sunday').toHaveText('Pancake supper');
    await button(page, 'One person more').click();
    await tab.reload();
    await expect(dinners(tab), 'week of the other tab').toHaveText([...filled.slice(0, 6), 'Pancake supper']);
    await expect(tab.locator('#people'), 'people in the other tab').toHaveText('3');

    // WHEN the page stays open past midnight, THEN "Today" moves on; WHEN a new week is wanted, THEN no word speaks of others
    await expect(today, 'today').toHaveText('Wed');
    await page.clock.fastForward('03:00');
    await expect(today, 'today').toHaveText('Thu');
    await button(top, 'New week').click();
    await expect(page.getByText(/everybody who sees/i).filter({ visible: true }), 'words about others').toHaveCount(0);
    await button(top, 'Yes, new week').click();
    await week(page, []);

    // WHEN three dinners are picked and sharing fails for longer, THEN the page says when to come back; WHEN it fails once, THEN they join the
    // shared week, also where Ben took one off; his dinner, which could not be seen here, stays
    for (const [day, dish] of [['Tuesday', 'Pancake supper'], ['Thursday', 'Bean tacos'], ['Friday', 'Bean tacos']]) await pick(page, day, dish);
    await page.unroute('**/_bp/state/v1');
    for (const [times, text] of [[2, LATER], [1, '']]) {
        await app.refuse(page, '**/_bp/state/v1', { times });
        await page.reload();
        await expect(note, `note after ${times} refusals`).toHaveText(text);
    }
    await allSaved(page);
    await week(page, ['Pick a dinner', 'Pancake supper', 'Pick a dinner', 'Fish with greens', 'Bean tacos']);
    expect(saved(app), 'stored changes').toEqual([['d.1 r8', 'd.4 r4', 'p 3'], ['d.1 ', 'd.3 r7']]);
});

test("an author's own dishes: only the sums are rounded, a dish taken out frees its evening, a list that cannot be read says so", async ({ app }) => {
    // GIVEN a dinner saved before the author put one dish for three people in place of all others
    const page = await app.open();
    await picked(page, 'Monday', 'Tomato pasta');
    const items = [['Dill', 1, 'Bund'], ['Eggs', 2], ['Flour', 750, 'g'], ['Milk', 101, 'ml'], ['Oil', 1, 'tbsp'],
        ['Rice', 1.4, 'kg'], ['Sage', 1, 'leaf'], ['Stock', 0.06, 'l'], ['Yeast', 2, 'g']];
    const own = JSON.stringify([{ id: 'stew', name: 'Stew', serves: 3, items }]);
    await app.edited(page, 'recipes', () => own);
    await ready(page);
    await week(page, []);
    await list(page, [], []);
    // WHEN two people eat it once and then twice, THEN g and ml go to the nearest 5, kg and l to one decimal, what is counted to the next whole one
    for (const [day, amounts] of [
        ['Tuesday', 'Dill 1 Bund Eggs 2 Flour 500 g Milk 65 ml Oil 1 tbsp Rice 0.9 kg Sage 1 leaf Stock 0.1 l Yeast 5 g'],
        ['Friday', 'Dill 2 Bund Eggs 3 Flour 1 kg Milk 135 ml Oil 2 tbsp Rice 1.9 kg Sage 2 leaves Stock 0.1 l Yeast 5 g'],
    ]) {
        await picked(page, day, 'Stew');
        await list(page, [`OTHER ${amounts}`], []);
    }
    // WHEN the last bracket is missing, THEN the page says that it could not read the dishes and has none to pick
    await app.edited(page, 'recipes', () => own.slice(0, -1));
    await expect(page.locator('#note'), 'note').toHaveText('The dishes on this page could not be read.');
    await ready(page);
    await week(page, []);
    await expect(button(page, 'Fill the week'), 'Fill the week').toBeDisabled();
});

test('a browser that blocks its storage: the page says how long the week lasts and still takes a dinner, or what saving needs', async ({ app }) => {
    const page = await app.open();
    await app.withoutStorage(page);
    await expect(page.locator('#note'), 'note').toHaveText('Your week is not saved here: it lasts until you reload.');
    await pick(page, 'Monday', 'Egg fried rice');
    await list(page, ['FRUIT AND VEGETABLES Carrots 1', 'CUPBOARD Rice 200 g', 'FRIDGE Eggs 3 Peas 150 g'], []);
    await expect(page.locator('#status'), 'notice').toHaveText('');

    // WHEN the page could save and only the browser's block is in the way, THEN it says so and takes the dinner back
    const blocked = await app.open();
    await app.withoutCookies(blocked);
    await pick(blocked, 'Monday', 'Egg fried rice');
    await line(blocked, 'Not saved.');
    await expect(blocked.locator('.err'), 'reason').toHaveText('Saving needs cookies. Allow cookies for this page, then reload.');
    await week(blocked, []);
});

test.describe('with the settings of demo.json', () => {
    test.use({ demo: true });
    test('works inside a frame, and a visitor who sees only their own week is told so', async ({ app }) => {
        const planner = (await app.open({ ...PHONE, framed: true })).frameLocator('iframe');
        await ready(planner);
        await app.shot('375-light-framed');
        await picked(planner, 'Sunday', 'Baked potatoes with beans');
        await whose(planner, []);
        const ben = await app.visitor('ben');
        await week(ben, []);
        await whose(ben, [ALONE]);
        expect(saved(app), 'stored changes').toEqual([['d.6 r6']]);
    });
});
