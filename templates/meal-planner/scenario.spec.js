import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const item = (page, name) => page.getByRole('checkbox', { name });
const more = (page) => page.getByLabel('Add something else');
const line = (page, text) => expect(page.locator('#saved'), 'line about saving').toHaveText(text);
const allSaved = (page) => line(page, 'All saved.');
// Every control stays disabled until the saved week is read, so "enabled" means the page is ready.
const ready = (page) => expect(button(page, 'One person more'), 'page is ready').toBeEnabled();
// What is stored per visitor: only their own changes, without the numbers that order them.
const saved = (app) => app.entries('week').map(({ value }) => Object.entries(value.c).map(([cell, [, now]]) => `${cell.replace(/^x\..+/, 'added')} ${now}`).sort());

// The dinners from Monday on, all later evenings are still free.
const week = (page, dinners) => expect(page.locator('.dinner .nm'), 'dinners of the week')
    .toHaveText([...dinners, ...Array(7 - dinners.length).fill('Pick a dinner')]);
// The whole shopping list as it reads on screen, one text per aisle, then the names that are ticked.
async function list(page, aisles, ticked) {
    await expect(page.locator('.aisle'), 'shopping list by aisle').toHaveText(aisles, { useInnerText: true });
    await expect(page.locator('.row').filter({ has: page.locator(':checked') }).locator('.nm'), 'ticked').toHaveText(ticked);
}

const byMouse = { type: (field, text) => field.fill(text), press: (control) => control.click() };
// A narrow page shows either the week or the list, a wide one both.
const showList = (page) => page.getByRole('button', { name: /^Shopping list/ }).click();
const byTouch = { ...byMouse, press: (control) => control.tap(), tick: (box) => box.tap(), showList };
const byKeyboard = { type: (field, text) => field.pressSequentially(text), press: (control) => control.press('Enter'), tick: (box) => box.press('Space'), showList: () => {} };

async function pick(page, day, dish, act = byMouse) {
    await act.press(page.getByRole('button', { name: `${day}: ` }));
    const dishes = page.getByRole('group', { name: `Dinner for ${day}` });
    await expect(dishes, 'opened dishes').toBeInViewport({ ratio: 1 });
    await act.press(dishes.getByRole('button', { name: dish }));
}

// What takes something away asks first: the second press counts half a second later.
const sure = (page, control) => control.click().then(() => page.clock.fastForward(500)).then(() => control.click());
const picked = (page, day, dish) => pick(page, day, dish).then(() => allSaved(page));
const add = (page, what) => more(page).fill(what).then(() => button(page, 'Add').click());

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: two dinners add up into one list, all kept after a reload`, async ({ app }) => {
        // GIVEN an empty week
        const page = await app.open({ width, theme });
        await ready(page).then(() => week(page, []));
        await app.shot(`${width}-${theme}-start`);
        // WHEN the visitor picks two dinners that both need onions and tomatoes
        await pick(page, 'Monday', 'Tomato pasta', act);
        await pick(page, 'Tuesday', 'Lentil soup', act);
        // THEN each stands once in the list with the sum, sorted by aisle, and a tick counts
        await act.showList(page);
        await list(page, ['FRUIT AND VEGETABLES Basil 1 bunch Carrots 3 Onions 3 Tomatoes 600 g', 'CUPBOARD Lentils 200 g Pasta 200 g', 'BAKERY Bread 1 loaf'], []);
        await act.tick(item(page, 'Onions'));
        await expect(page.locator('#count'), 'count').toHaveText('1 of 7 in the basket');
        await allSaved(page);
        await expect(page.locator('.fly'), 'marks over the counts').toHaveCount(0);
        await app.shot(`${width}-${theme}-done`);
        // WHEN two more people come and oil is missing, THEN the amounts double, the ticked onions are open again
        for (let i = 0; i < 2; i += 1) await act.press(button(page, 'One person more'));
        await act.type(more(page), 'Olive oil');
        await act.press(button(page, 'Add'));
        const four = ['FRUIT AND VEGETABLES Basil 2 bunches Carrots 6 Onions 3 more of 6 Tomatoes 1.2 kg', 'CUPBOARD Lentils 400 g Pasta 400 g', 'BAKERY Bread 2 loaves', 'ALSO Olive oil ×'];
        await list(page, four, []);
        await allSaved(page);
        await page.reload();
        await week(page, ['Tomato pasta', 'Lentil soup']);
        await list(page, four, []);
        expect(saved(app), 'stored changes').toEqual([['added Olive oil', 'd.0 r1', 'd.1 r2', 'p 4', 't.onions|pcs 3']]);
    });
}

test('two visitors change one week, the author removes the changes of one', async ({ app }) => {
    // GIVEN Ada's two dinners, which Ben sees too
    const ada = await app.visitor('ada');
    await pick(ada, 'Monday', 'Tomato pasta');
    await picked(ada, 'Tuesday', 'Lentil soup');
    const ben = await app.visitor('ben');
    await week(ben, ['Tomato pasta', 'Lentil soup']);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    // WHEN both tick at the same moment and Ben adds something, THEN nothing is lost and markup is plain text
    await Promise.all([item(ada, 'Onions').check(), item(ben, 'Tomatoes').check()]);
    await add(ben, '<b>Ice</b> &amp; tea');
    await Promise.all([allSaved(ada), allSaved(ben)]);
    const [cupboard, bakery, also] = ['CUPBOARD Lentils 200 g Pasta 200 g', 'BAKERY Bread 1 loaf', 'ALSO <b>Ice</b> &amp; tea ×'];
    for (const page of [ada, ben]) {
        await page.reload();
        await list(page, ['FRUIT AND VEGETABLES Basil 1 bunch Carrots 3 Onions 3 Tomatoes 600 g', cupboard, bakery, also], ['Onions', 'Tomatoes']);
    }
    // WHEN Ada changes Monday twice, which Ben's page never hears, and he picks another dinner for it, THEN his later choice counts
    // for both, and what is in the basket stays there
    await ben.route(/_stats/, () => {});
    await picked(ada, 'Monday', 'Egg fried rice');
    await picked(ada, 'Monday', 'Tomato pasta');
    await picked(ben, 'Monday', 'Fish with greens');
    await ada.reload().then(() => week(ada, ['Fish with greens', 'Lentil soup']));
    await list(ada, ['FRUIT AND VEGETABLES Carrots 3 Green beans 250 g Lemon 1 Onions 2 Potatoes 400 g Tomatoes 200 g', 'CUPBOARD Lentils 200 g', bakery, 'FRIDGE Fish 300 g', also], ['Onions', 'Tomatoes']);
    expect(saved(app), 'stored changes').toEqual([['d.0 r1', 'd.1 r2', 't.onions|pcs 3'], ['added <b>Ice</b> &amp; tea', 'd.0 r7', 't.tomatoes|g 600']]);
    // WHEN the author opens the page, THEN each row says what that person changed, typed words first
    const author = await app.owner({ width: 375, now: Date.now() }), entry = (changes) => new RegExp(`^${changes}visitor \\w{6} · just nowRemove$`);
    const entries = author.locator('#owner-list li'), remove = entries.nth(1).getByRole('button');
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(entries, 'all entries').toHaveText([entry('Mon: Tomato pasta, Tue: Lentil soup, 1 tick'), entry('<b>Ice</b> &amp; tea, Mon: Fish with greens, 1 tick')]);
    await app.shot('375-light-author');
    // WHEN Remove is pressed twice, quickly, THEN it only asks, and the question goes away again
    await remove.dblclick();
    await expect(remove, 'question').toHaveText('Sure?');
    await author.clock.fastForward(4_000);
    await expect(remove, 'button after 4 seconds').toHaveText('Remove');
    expect(saved(app).length, 'stored entries').toBe(2);
    // WHEN the answer cannot reach the server, THEN the reason stands in Ben's row; once it can, only his changes go and Ada's row has the focus
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.context().setOffline(true);
    await sure(author, remove);
    await expect(entries.nth(1).locator('#owner-status'), 'reason in the row').toHaveText("Couldn't reach BrewPage. Check your connection and try again.");
    await author.context().setOffline(false);
    await sure(author, remove);
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await week(author, ['Tomato pasta', 'Lentil soup']);
    expect(saved(app), 'stored changes').toEqual([['d.0 r1', 'd.1 r2', 't.onions|pcs 3']]);
    // WHEN Ben is back, THEN the author's list follows by itself and the focus stays on Ada's row
    await picked(ben, 'Saturday', 'Bean tacos');
    await Promise.all([author.waitForResponse(/_stats/), author.clock.fastForward(7_000)]);
    await expect(entries, 'all entries').toHaveText([entry('Mon: Tomato pasta, Tue: Lentil soup, 1 tick'), entry('Sat: Bean tacos')]);
    await expect(entries.nth(0).getByRole('button'), 'Remove in the same row').toBeFocused();
    // WHEN both pick for Wednesday at the same moment, THEN both see the same dinner; which one is left open here. WHEN Ada takes Thursday,
    // which Ben's page has not heard yet, and he fills the week, THEN hers stays. Lentil soup is on his page already, so it is never one of his.
    await Promise.all([pick(ada, 'Wednesday', 'Bean tacos'), pick(ben, 'Wednesday', 'Pancake supper')]);
    await Promise.all([allSaved(ada), allSaved(ben)]);
    await ben.reload();
    await expect(ben.locator('.dinner .nm').nth(2), 'dinner on Wednesday').toHaveText(/^(Bean tacos|Pancake supper)$/);
    const dinners = await ben.locator('.dinner .nm').allInnerTexts();
    await picked(ada, 'Thursday', 'Lentil soup');
    await button(ben, 'Fill the week').click().then(() => allSaved(ben));
    await ada.reload();
    await expect(ada.locator('.dinner .nm'), 'one week for both').toHaveText([...dinners.slice(0, 3), 'Lentil soup', ...Array(3).fill(/^(?!Pick a dinner)/)]);
    // WHEN Ben starts a new week, THEN he is told whose it is and it is empty for both
    await button(ben.locator('#list-box'), 'New week').click();
    await expect(ben.locator('#ask p'), 'question').toHaveText('Start a new week? This clears the dinners, the ticks and everything added to the list, for everybody who sees this week.');
    await button(ben, 'Yes, new week').click().then(() => allSaved(ben));
    await ada.reload().then(() => week(ada, []));
});

test('says what is missing, sends changes again after a lost connection, takes back what has no room', async ({ app }) => {
    const page = await app.open({ width: 375, now: Date.now() }), error = page.locator('.err'), asked = [];
    page.on('dialog', (dialog) => { asked.push(dialog.type()); return dialog.dismiss(); });
    // WHEN a visitor leaves right after a pick, THEN the browser asks first, and after "Stay" the pick is saved
    await pick(page, 'Monday', 'Egg fried rice');
    await page.evaluate(() => location.reload());
    await allSaved(page);
    // WHEN nothing is typed, THEN the page asks for it; a word that is typed but not added survives a reload like the pick and the open tab
    await showList(page);
    await button(page, 'Add').click();
    await expect(error, 'error under the field').toHaveText('Write what you need first.');
    await app.shot('375-light-error');
    await more(page).fill('Bin bags');
    await page.reload().then(() => week(page, ['Egg fried rice']));
    expect(asked, 'questions of the browser').toEqual(['beforeunload']);
    await expect(more(page), 'word that was not added').toHaveValue('Bin bags');
    // WHEN it is added twice, THEN the page says that it is there. WHEN two added items and then the ticks go, THEN each press asks first,
    // and the focus and the place on the screen stay there
    await button(page, 'Add').click().then(() => add(page, 'bin bags'));
    await expect(error, 'error under the field').toHaveText('Already in the list: Bin bags.');
    await add(page, 'Soap');
    await item(page, 'Eggs').check();
    for (const [name, next] of [['Remove Bin bags', 'Remove Soap'], ['Remove Soap', 'Add'], ['Clear ticks', 'New week']]) {
        await sure(page, page.getByRole('button', { name }));
        await expect(button(page, next), `focus after ${name}`).toBeFocused();
        await expect(button(page, next), `place after ${name}`).toBeInViewport({ ratio: 1 });
    }
    await list(page, ['FRUIT AND VEGETABLES Carrots 1', 'CUPBOARD Rice 200 g', 'FRIDGE Eggs 3 Peas 150 g'], []);
    await allSaved(page);
    // WHEN the connection is lost in two tabs, THEN both say so and save by themselves once it is back, and nothing of either is lost
    const tab = await page.context().newPage(), waits = 'Not saved yet. Keep this page open, your changes are sent again soon.';
    await tab.goto(page.url()).then(() => ready(tab));
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await page.context().setOffline(true);
    await item(page, 'Eggs').check().then(() => line(page, waits));
    await pick(tab, 'Tuesday', 'Lentil soup').then(() => line(tab, waits));
    await page.context().setOffline(false);
    await Promise.all([allSaved(page), allSaved(tab)]);
    expect(saved(app), 'stored changes').toEqual([['d.0 r5', 'd.1 r2', 't.eggs|pcs 3']]);
    await picked(tab, 'Tuesday', 'Take it off the week');
    await tab.close();
    // WHEN there is no room for a new item, THEN it leaves the list. The refusal is given here: a real one takes a very long list.
    const full = { status: 413, json: { status: 413, code: 'STATE_TOO_LARGE', message: 'This is too big.' } };
    await page.route('**/week/me', (route) => (route.request().method() === 'PUT' ? route.fulfill(full) : route.fallback()));
    app.expectError(/status of 413/);
    await add(page, 'Olive oil');
    await expect(error, 'error under the field').toHaveText('The list is full. Remove something to add more.');
    await list(page, ['FRUIT AND VEGETABLES Carrots 1', 'CUPBOARD Rice 200 g', 'FRIDGE Eggs 3 Peas 150 g'], ['Eggs']);
    expect(saved(app), 'stored changes').toEqual([['d.0 r5', 't.eggs|pcs 3']]);
});

test('without Page data the page fills the free evenings, keeps the week in this browser and saves it once sharing is back', async ({ app }) => {
    // GIVEN a Wednesday, two minutes before midnight, a saved dinner of the visitor, which Ben takes off, one of his, and a copy that cannot save
    const page = await app.open({ now: new Date('2026-05-13T23:58:00Z') }), dinners = page.locator('.dinner .nm'), today = page.locator('.today b');
    const top = page.locator('#week-box'), note = page.locator('#note'), fill = button(page, 'Fill the week'), ben = await app.visitor('ben');
    await picked(page, 'Tuesday', 'Lentil soup').then(() => ben.reload());
    for (const [day, dish] of [['Tuesday', 'Take it off the week'], ['Thursday', 'Fish with greens']]) await picked(ben, day, dish);
    await app.withoutPageData(page);
    await expect(note, 'note').toHaveText('Your week stays in this browser only.');
    await expect(today, 'today').toHaveText('Wed');
    await expect(button(top, 'New week'), 'new week over an empty one').toBeHidden();
    const place = await fill.boundingBox();
    await pick(page, 'Monday', 'Pancake supper');
    await expect(button(top, 'New week'), 'new week over one dinner').toBeVisible();
    expect(await fill.boundingBox(), 'place of "Fill the week"').toEqual(place);
    await fill.click().then(() => expect(fill, 'nothing left to fill').toBeDisabled());
    await expect(page.locator('.dinner.empty'), 'free evenings').toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Monday: ' }), 'first evening').toBeFocused();
    const filled = await dinners.allInnerTexts();
    expect([filled[0], new Set(filled).size], 'own choice, different dishes').toEqual(['Pancake supper', 7]);
    await page.reload();
    await expect(dinners, 'week after a reload').toHaveText(filled);
    // WHEN the week changes in another tab, THEN it changes here too, so the next save here keeps it
    const tab = await page.context().newPage();
    await tab.route('**/_bp/state/v1', (route) => route.fulfill({ status: 404, json: { status: 404, message: 'Not available.' } }));
    await tab.goto(page.url()).then(() => pick(tab, 'Sunday', 'Pancake supper'));
    await expect(dinners.nth(6), 'dinner on Sunday').toHaveText('Pancake supper');
    await button(page, 'One person more').click();
    await tab.reload();
    await expect(tab.locator('.dinner .nm'), 'week of the other tab').toHaveText([...filled.slice(0, 6), 'Pancake supper']);
    await expect(tab.locator('#people'), 'people in the other tab').toHaveText('3');
    // WHEN the page stays open past midnight, THEN "Today" moves on. WHEN a new week is wanted, THEN its button over the week asks there, without a word about others
    await page.clock.fastForward('03:00');
    await expect(today, 'today').toHaveText('Thu');
    await button(top, 'New week').click();
    await expect(page.getByText(/everybody who sees/i).filter({ visible: true }), 'words about others').toHaveCount(0);
    await button(top, 'Yes, new week').click().then(() => week(page, []));
    await expect(fill, 'fill again').toBeEnabled();
    // WHEN three dinners are picked and the server fails twice, THEN the page says that a reload may help. WHEN it then refuses to save them and
    // the visitor goes on, THEN they join at the next visit, also where Ben took one off; his dinner, which could not be seen here, stays
    for (const [day, dish] of [['Tuesday', 'Pancake supper'], ['Thursday', 'Bean tacos'], ['Friday', 'Bean tacos']]) await pick(page, day, dish);
    let fails = 2, refused = 1;
    for (const status of [503, 403]) app.expectError(new RegExp(`status of ${status}`));
    await page.route('**/week/me', (route) => (route.request().method() === 'PUT' && refused-- > 0 ? route.fulfill({ status: 403, json: { status: 403, message: 'Refused.' } }) : route.fallback()));
    await page.route('**/_bp/state/v1', (route) => (fails-- > 0 ? route.fulfill({ status: 503, body: 'busy' }) : route.continue()));
    await page.reload();
    await expect(note, 'note').toHaveText('Sharing is not available right now. Reload the page or try again later. Until then your week is kept in this browser.');
    fails = 1;
    await page.reload().then(() => line(page, 'Not saved.'));
    await picked(page, 'Monday', 'Egg fried rice').then(() => page.reload());
    await allSaved(page);
    await week(page, ['Egg fried rice', 'Pancake supper', 'Pick a dinner', 'Fish with greens', 'Bean tacos']);
    // WHEN the only pick of the next failure is for Ben's evening, THEN it is let go, also once that evening is free again
    fails = 2;
    await page.reload().then(() => pick(page, 'Thursday', 'Bean tacos'));
    await page.reload().then(() => ready(page));
    await picked(ben, 'Thursday', 'Take it off the week').then(() => page.reload());
    await week(page, ['Egg fried rice', 'Pancake supper', 'Pick a dinner', 'Pick a dinner', 'Bean tacos']);
    expect(saved(app), 'stored changes').toEqual([['d.0 r5', 'd.1 r8', 'd.4 r4', 'p 3'], []]);
});

test.describe('with the settings of demo.json', () => {
    test.use({ demo: true });
    test('works inside a frame, and a visitor who sees only their own week is told so', async ({ app }) => {
        const planner = (await app.open({ width: 375, framed: true })).frameLocator('iframe'), lead = 'Pick a dinner for each evening. The ingredients add up into one shopping list, sorted by aisle.';
        await ready(planner).then(() => app.shot('375-light-framed'));
        await picked(planner, 'Sunday', 'Baked potatoes with beans');
        await expect((await app.visitor('ben')).locator('.lead'), 'intro').toHaveText(`${lead} You see only your own week here.`, { useInnerText: true });
        expect(saved(app), 'stored changes').toEqual([['d.6 r6']]);
    });
});
