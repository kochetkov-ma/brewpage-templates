import { expect, matrix, test } from '../../tests/fixtures.js';

const PHONE = { width: 375 };
const LATER = 'Sharing is not available right now. Reload the page or try again later. Until then your trip is kept in this browser.';
// The example people and their costs leave with the first real cost, the example stops stay.
const EXAMPLE = ['M Mia Example', 'T Tomás Example', 'P Priya Example'], EXAMPLE_OWES = ['P Priya pays M Mia 35.00', 'T Tomás pays M Mia 10.00'];
const DAY_2 = { 'Boat to the lighthouse': 'Mia, Tomás, Priya', 'Picnic on the long beach': 'Tomás, Priya', 'Grill night in the garden': 'Mia, Tomás, Priya' };
const ONLY_ADA = { 'Boat to the lighthouse': 'Ada (you)', 'Picnic on the long beach': '', 'Grill night in the garden': '' };
const PARTY ='Change my name or add people';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const field = (page, label) => page.getByLabel(label, { exact: true });
const notice = (page, text) => expect(page.locator('#status'), 'notice').toHaveText(text);
// Every button stays disabled until the saved trip is read, so "enabled" means the page is ready.
const ready = (page) => expect(button(page, 'Edit trip'), 'page is ready').toBeEnabled();
// Whole lists as they read on screen, the letter in the coloured circle included: "A Ada (you)".
const rows = (list) => (page, texts) => expect(page.locator(`${list} > li`), `rows of ${list}`).toHaveText(texts, { useInnerText: true });
const people = rows('#people'), owes = rows('#pays'), bills = rows('#bills');
// What is stored, one entry per person: amounts are whole cents.
const saved = (app) => app.entries('trip').map(({ value }) => ({
    name: value.name, with: value.plus.filter(Boolean), stops: value.stops.map((s) => `${s.d} ${s.t} ${s.x}`), costs: value.paid.map((c) => `${c.x} ${c.a}`),
}));
// The page asks for news every 5 seconds: moves its clock on to the next reading and waits for that.
const news = (page) => Promise.all([page.waitForResponse(/_stats/), page.clock.fastForward(7_000)]);

// The stops of day 2 in their order, each with the names of who is in.
async function dayTwo(page, stops) {
    const day = page.locator('.day').nth(1);
    await expect(day.locator('.x'), 'stops of day 2').toHaveText(Object.keys(stops));
    await expect(day.locator('.names'), 'who is in').toHaveText(Object.values(stops));
}

// A narrow page shows either the plan or the costs, a wide one both.
const showCosts = (page) => page.getByRole('tab', { name: 'Costs' }).click();
const showPlan = (page) => page.getByRole('tab', { name: 'Plan' }).click();
const byMouse = { press: (control) => control.click() }, byTouch = { press: (control) => control.tap(), showCosts };
const byKeyboard = { press: (control) => control.press('Enter'), showCosts: () => {} };

async function join(page, name, act = byMouse, says = `Welcome, ${name}!`) {
    await page.locator('#join').getByLabel('Your name').fill(name);
    await act.press(button(page, 'Join'));
    await notice(page, says);
}
async function goIn(page, stop) {
    await button(page, `I'm in: ${stop}`).click();
    await notice(page, `You're in: ${stop}.`);
}
// Opens a form with one button, fills its fields and saves it with another.
async function send(page, open, texts, save, act = byMouse) {
    await act.press(button(page, open));
    for (const [label, text] of Object.entries(texts)) await field(page, label).fill(text);
    await act.press(button(page, save));
}
const pay = (page, what, amount, act) => send(page, 'Add a cost', { 'What was it for?': what, 'Amount in EUR': amount }, 'Save cost', act);

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: join, add a stop, split a cost to the cent, all kept after a reload`, async ({ app }) => {
        // GIVEN the example trip nobody has joined
        const page = await app.open({ width, theme });
        await ready(page);
        await dayTwo(page, DAY_2);
        await app.shot(`${width}-${theme}-start`);

        // WHEN Ada joins with two people, adds a stop and is in for the next one that day
        await join(page, 'Ada', act);
        await send(page, PARTY, { 'First person with you': 'Leo', 'Second person with you': 'Zoe' }, 'Save', act);
        await act.press(button(page, 'Add a stop'));
        await field(page, 'Day').selectOption('Day 2, Sat, May 15');
        await send(page, 'Add a stop', { 'Time (optional)': '07:15', What: 'Morning swim' }, 'Save stop', act);
        await act.press(button(page, "I'm in: Boat to the lighthouse"));
        await dayTwo(page, { 'Morning swim': 'Ada (you)', ...DAY_2, 'Boat to the lighthouse': 'Mia, Tomás, Priya, Ada (you)' });

        // WHEN she pays 100.00 for the three of them, THEN no cent is lost, the example costs are gone, and all of it is there after a reload
        await act.showCosts(page);
        await owes(page, EXAMPLE_OWES);
        await pay(page, 'Fuel', '100', act);
        await notice(page, 'Saved: Fuel, 100.00.');
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await people(page, ['A Ada (you)', 'L Leo, with Ada', 'Z Zoe, with Ada']);
        await dayTwo(page, { 'Morning swim': 'Ada (you)', ...ONLY_ADA });
        await act.showCosts(page);
        await owes(page, ['L Leo pays A Ada (you) 33.33', 'Z Zoe pays A Ada (you) 33.33']);
        expect(saved(app), 'stored entries').toEqual([{ name: 'Ada', with: ['Leo', 'Zoe'], stops: ['2 07:15 Morning swim'], costs: ['Fuel 10000'] }]);
    });
}

test('two people share the stops, the costs and the trip name, the author removes one of them', async ({ app }) => {
    // GIVEN Ada and Ben, who are both in for the boat
    const ada = await app.visitor('ada'), ben = await app.visitor('ben', { now: Date.now() });
    for (const [page, name] of [[ada, 'Ada'], [ben, 'Ben']]) {
        await join(page, name);
        await goIn(page, 'Boat to the lighthouse');
    }
    await ben.reload();
    await dayTwo(ben, { ...DAY_2, 'Boat to the lighthouse': 'Mia, Tomás, Priya, Ada, Ben (you)' });
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN Ada pays 41.01 for herself alone, THEN only she reads how to share it: Ben has no Edit there
    await ada.reload();
    await button(ada, 'Add a cost').click();
    await field(ada, 'Ben').uncheck();
    await pay(ada, 'Food', '41.01');
    await notice(ada, 'Saved: Food, 41.01.');
    await expect(ada.locator('#settled'), 'hint for Ada').toHaveText('Friends open this page and join. Add others at the top, then edit your cost.');
    await ben.reload();
    await expect(ben.locator('#settled'), 'hint for Ben').toHaveText('Nobody shares a cost yet.');

    // WHEN Ben pays 30.00 for both and Ada ticks him in hers, THEN the debt turns round, the odd cent is hers and markup is plain text
    await pay(ben, '<b>Taxi</b> &amp; tip', '30');
    await owes(ben, ['A Ada pays B Ben (you) 15.00']);
    await expect(ben.locator('#payback'), 'hint about paybacks').toHaveText('Money paid back? If you paid, add a cost and tick only the person who got it. Others add theirs.');
    await ada.reload();
    await button(ada, 'Edit Food').click();
    await field(ada, 'Ben').check();
    await button(ada, 'Save cost').click();
    await owes(ada, ['B Ben pays A Ada (you) 5.50']);
    await bills(ada, ['Food 41.01 Paid by Ada (you), for Ada (you), Ben Edit Remove', '<b>Taxi</b> &amp; tip 30.00 Paid by Ben, for Ada (you), Ben']);

    // WHEN Ada saves a name and a first day while Ben's form is open and he changes only the name, THEN his name and her day count
    await button(ben, 'Edit trip').click();
    await send(ada, 'Edit trip', { 'Trip name': 'Island week', 'First day': '2027-06-01' }, 'Save trip');
    await notice(ada, 'Saved: the trip.');
    await send(ben, 'Edit trip', { 'Trip name': 'Lighthouse weekend' }, 'Save trip');
    await notice(ben, 'Saved: the trip.');
    await ada.reload();
    await expect(ada.locator('h1'), 'trip name').toHaveText('Lighthouse weekend');
    await expect(ada.locator('#dates'), 'dates').toHaveText('Tue, Jun 1 – Thu, Jun 3, 2027');
    await goIn(ada, 'Picnic on the long beach');

    // WHEN the author opens the page, THEN every person is listed
    const author = await app.owner({ ...PHONE, now: Date.now() }), entries = author.locator('#owner-list li');
    const entry = (name) => new RegExp(`^${name}0 stops · 1 cost · just now · visitor \\w{6}Remove$`);
    await expect(entries, 'all entries').toHaveText([entry('Ada'), entry('Ben')]);
    await app.shot('375-light-author');

    // WHEN Ben's entry is removed while he writes a stop, after a slip and a lost connection, THEN only his cost goes, the trip keeps its name
    await button(ben, 'Add a stop').click();
    await field(ben, 'What').fill('Swim');
    await app.nearlyRemoveRow(author, entries.last());
    await app.removeRow(author, entries.last());
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(entries.getByRole('button'), 'the next Remove').toBeFocused();
    await expect(author.locator('h1'), 'trip name').toHaveText('Lighthouse weekend');
    await showCosts(author);
    await owes(author, ['– Someone who left pays A Ada 20.50']);

    // WHEN Ben's page has heard it and he saves his stop, THEN he is back with that stop only, and the author's list follows by itself
    await news(ben);
    await expect(ben.locator('#join'), 'Ben is off the trip').toBeVisible();
    await button(ben, 'Save stop').click();
    await notice(ben, 'Saved: Swim.');
    await news(author);
    await expect(entries, 'all entries').toHaveText([/^Ada0 stops · 1 cost/, /^Ben1 stop · 0 costs/]);
    const adas = { name: 'Ada', with: [], stops: [], costs: ['Food 4101'] }, bens = { name: 'Ben', with: [], stops: ['1  Swim'], costs: [] };
    expect(saved(app), 'stored entries').toEqual([adas, bens]);
});

test('asks for what is missing, a refused change stays typed, a saved one can be corrected and removed', async ({ app }) => {
    // WHEN the name is missing, THEN the page asks; Join carries out the press that waited for the name
    const page = await app.open({ ...PHONE, now: new Date('2027-05-01T12:00:00Z') }), error = page.locator('.err'), amount = field(page, 'Amount in EUR');
    await button(page, "I'm in: Sunset on the pier").click();
    await expect(page.locator('#join .err'), 'error at the name field').toHaveText('Add your name first.');
    await join(page, 'Ada', byMouse, "You're in: Sunset on the pier.");

    // WHEN only the hour of a time is typed, THEN the page asks for the rest and saves nothing yet
    await button(page, 'Add a stop').click();
    await field(page, 'Time (optional)').pressSequentially('09');
    await send(page, 'Add a stop', { What: 'Swim' }, 'Save stop');
    await expect(error, 'error under the time').toHaveText('Write the full time, or clear the field.');
    await field(page, 'Time (optional)').fill('');
    await button(page, 'Save stop').click();
    await notice(page, 'Saved: Swim.');

    // WHEN the amount is not a number, THEN the page asks for one; what was typed is there after a reload and after another form
    await showCosts(page);
    await pay(page, 'Boat hire', 'about 30');
    await page.reload();
    await expect(amount, 'amount after a reload').toHaveValue('about 30');
    await button(page, 'Save cost').click();
    await expect(error, 'error under the amount').toHaveText('Write an amount like 24.50.');
    await app.shot('375-light-error');
    await button(page, PARTY).click();
    await button(page, 'Add a cost').click();
    await expect(amount, 'amount after another form').toHaveValue('about 30');
    await button(page, 'Cancel').click();

    // WHEN the server has no room for a stop with a new day, THEN its form is still there. The refusal is given here: a real one takes a very long plan.
    await app.refuse(page, '**/trip/me', { method: 'PUT', status: 413, json: { code: 'STATE_TOO_LARGE', message: 'This is too big.' } });
    await showPlan(page);
    await button(page, 'Edit Swim').click();
    await field(page, 'Day').selectOption('Day 3, Sun, May 16');
    await button(page, 'Save stop').click();
    await expect(error, 'error in the form').toHaveText('Your part of the trip is full. Remove a stop or a cost to add more.');
    await expect(field(page, 'Day'), 'day in the form').toHaveValue('3');
    expect(saved(app), 'stored entries').toEqual([{ name: 'Ada', with: [], stops: ['1  Swim'], costs: [] }]);
    await button(page, 'Save stop').click();
    await expect(page.locator('.day').nth(2).locator('.x'), 'stops of day 3').toHaveText(['Sunday market', 'Train home', 'Swim']);

    // WHEN a cost is corrected once more while its save is under way, THEN the form stays open with it, for the next save; then it is removed
    await showCosts(page);
    await pay(page, 'Boat hire', '€ 24,50');
    await bills(page, ['Boat hire 24.50 Paid by Ada (you), for Ada (you) Edit Remove']);
    const costArrives = await app.hold(page, '**/trip/me', { method: 'PUT' }), put = (request) => request.method() === 'PUT';
    await Promise.all([page.waitForRequest(put), send(page, 'Edit Boat hire', { 'Amount in EUR': '30' }, 'Save cost')]);
    await amount.fill('1 500 EUR');
    costArrives();
    await expect(error, 'word about the correction').toHaveText('Saved, but without your last change. Save again to keep it.');
    await button(page, 'Save cost').click();
    await bills(page, ['Boat hire 1,500.00 Paid by Ada (you), for Ada (you) Edit Remove']);
    await app.removeRow(page, page.locator('#bills > li'));
    await notice(page, 'Removed: Boat hire.');
    await owes(page, EXAMPLE_OWES);

    // WHEN the trip gets shorter and its first day is left half typed, THEN the page asks for a full date, and a reload brings the saved one back
    await button(page, 'Edit trip').click();
    await field(page, 'Number of days').selectOption('2');
    await field(page, 'First day').press('Backspace');
    await button(page, 'Save trip').click();
    await expect(error, 'error under the date').toHaveText('Write a full date that exists, or clear the field.');
    await page.reload();

    // WHEN that is saved, THEN the day of the swim is still there, after the trip
    await button(page, 'Save trip').click();
    await expect(page.locator('.day small'), 'dates of the days').toHaveText(['Fri, May 14', 'Sat, May 15', 'Sun, May 16 · after the trip']);

    // WHEN a second tab adds Leo while the form is open here, THEN Zoe comes along with him
    const tab = await app.tab(page);
    await button(page, PARTY).click();
    await send(tab, PARTY, { 'First person with you': 'Leo' }, 'Save');
    await notice(tab, 'Saved: Ada, Leo.');
    await send(page, PARTY, { 'First person with you': 'Zoe' }, 'Save');
    await notice(page, 'Saved: Ada, Leo, Zoe.');
    await people(page, ['A Ada (you)', 'L Leo, with Ada', 'Z Zoe, with Ada', ...EXAMPLE]);

    // WHEN one more person has a name that is already there, her own included, THEN the page says so at the field
    for (const name of ['Leo', 'Ada']) {
        await send(page, PARTY, { 'Third person with you': name }, 'Save');
        await expect(error, `error for a second ${name}`).toHaveText(`${name} is already here. Tell the two apart, for example ${name} B.`);
    }
    await button(page, 'Cancel').click();

    // WHEN the other tab saves while a slow save of this one is on its way, THEN neither change is lost
    const stopArrives = await app.hold(page, '**/trip/me', { method: 'PUT' });
    await showPlan(page);
    await Promise.all([page.waitForRequest(put), button(page, "I'm in: Picnic on the long beach").click()]);
    await button(tab, "I'm in: Grill night in the garden").click();
    stopArrives();
    await notice(tab, "You're in: Grill night in the garden.");
    await page.reload();
    await dayTwo(page, { ...DAY_2, 'Picnic on the long beach': 'Tomás, Priya, Ada (you)', 'Grill night in the garden': 'Mia, Tomás, Priya, Ada (you)' });

    // WHEN a reload comes before the answer to a save, THEN that cost is kept and the next one stands beside it
    await showCosts(page);
    const dinnerArrives = await app.hold(page, '**/trip/me', { method: 'PUT', times: 1, answer: true });
    await pay(page, 'Dinner', '30');
    await expect.poll(() => saved(app)[0].costs, 'stored costs').toEqual(['Dinner 3000']);
    await page.reload();
    dinnerArrives();
    const taxiArrives = await app.hold(page, '**/trip/me', { method: 'PUT' });
    await Promise.all([page.waitForRequest(put), pay(page, 'Taxi', '12')]);
    // WHEN that one is corrected during its save and another form is opened, THEN the correction waits in its row
    await amount.fill('15');
    await button(page, PARTY).click();
    taxiArrives();
    await notice(page, 'Saved: Taxi, 12.00.');
    await bills(page, ['Dinner 30.00', 'Taxi 12.00'].map((cost) => `${cost} Paid by Ada (you), for Ada (you), Leo, Zoe Edit Remove`));
    await page.reload();
    await button(page, 'Edit Taxi').click();
    await expect(amount, 'amount in the row').toHaveValue('15');
    await button(page, 'Save cost').click();
    await notice(page, 'Saved: Taxi, 15.00.');

    // WHEN a save arrives only after the reload and the next cost is typed over it in the form that came back, THEN both are there
    await app.hold(page, '**/trip/me', { method: 'PUT', times: 1 });
    const [lunch] = await Promise.all([page.waitForRequest(put), pay(page, 'Lunch', '20')]);
    await page.reload();
    await expect(amount, 'amount after the reload').toHaveValue('20');
    await page.request.fetch(lunch);
    await pay(page, 'Bread', '4');
    await notice(page, 'Saved: Bread, 4.00.');
    await expect(page.locator('#bills .x'), 'all costs').toHaveText(['Dinner', 'Taxi', 'Lunch', 'Bread']);

    // WHEN a cost is corrected during its save, the next save is refused and it is corrected again, THEN it is one row
    const teaArrives = await app.hold(page, '**/trip/me', { method: 'PUT', times: 1 });
    await Promise.all([page.waitForRequest(put), pay(page, 'Tea', '3')]);
    await amount.fill('5');
    teaArrives();
    await expect(error, 'word about the correction').toHaveText('Saved, but without your last change. Save again to keep it.');
    await app.refuse(page, '**/trip/me', { method: 'PUT', status: 413, json: { code: 'STATE_TOO_LARGE', message: 'This is too big.' } });
    await button(page, 'Save cost').click();
    await expect(error, 'error in the form').toHaveText('Your part of the trip is full. Remove a stop or a cost to add more.');
    await amount.fill('6');
    await button(page, 'Save cost').click();
    await notice(page, 'Saved: Tea, 6.00.');
    await expect(page.locator('#bills .x'), 'all costs').toHaveText(['Dinner', 'Taxi', 'Lunch', 'Bread', 'Tea']);

    // WHEN a cost is saved but the answer is lost and only the amount is corrected, THEN it is one row too
    await app.lose(page, '**/trip/me', { method: 'PUT', times: 2 });
    await pay(page, 'Cake', '7');
    await expect(error, 'lost answer').toHaveText("Couldn't reach BrewPage. Check your connection and try again.");
    await amount.fill('8');
    await button(page, 'Save cost').click();
    await notice(page, 'Saved: Cake, 8.00.');
    await expect(page.locator('#bills .x'), 'all costs').toHaveText(['Dinner', 'Taxi', 'Lunch', 'Bread', 'Tea', 'Cake']);

    // WHEN Ada leaves, THEN the example trip is back
    for (const step of [button(page, PARTY), page.getByText('Remove me from the trip'), button(page, 'Yes, remove me')]) await step.click();
    await people(page, EXAMPLE);
    expect(saved(app), 'stored entries').toEqual([]);
});

test('without Page data the trip stays in this browser, two tabs of it lose nothing, and it is saved once sharing is back', async ({ app }) => {
    // GIVEN Ada, who is in for the boat and shares its price with Zoe
    const page = await app.open({ now: Date.now() }), note = page.locator('#note'), tab = await app.tab(page);
    await join(page, 'Ada');
    await goIn(page, 'Boat to the lighthouse');
    // WHEN Zoe is added in the middle of that cost, THEN its form comes back by itself
    await button(page, 'Add a cost').click();
    await field(page, 'Amount in EUR').fill('20');
    await send(page, PARTY, { 'First person with you': 'Zoe' }, 'Save');
    await notice(page, 'Saved: Ada, Zoe.');
    await expect(field(page, 'What was it for?'), 'form of the cost').toBeFocused();
    await field(page, 'What was it for?').fill('Boat');
    await button(page, 'Save cost').click();

    // WHEN Zoe moves to the last field and Ida B. is written into her old one, THEN the cost still names Zoe
    const boat = 'Boat 20.00 Paid by Ada (you), for Ada (you), Zoe Edit Remove';
    await send(page, PARTY, { 'First person with you': 'Ida B.', 'Third person with you': 'Zoe' }, 'Save');
    await notice(page, 'Saved: Ada, Zoe, Ida B.');
    await bills(page, [boat]);
    await people(page, ['A Ada (you)', 'Z Zoe, with Ada', 'I Ida B., with Ada']);

    // GIVEN a copy that cannot save, where she adds Leo
    for (const each of [page, tab]) await app.withoutPageData(each);
    await expect(note, 'no saving at all').toHaveText('Your trip stays in this browser only.');
    await join(page, 'Ada');
    await send(page, PARTY, { 'First person with you': 'Leo' }, 'Save');
    await notice(page, 'Saved: Ada, Leo.');

    // WHEN she pays the fuel here, and in the other tab Leo gives his half back, THEN both costs are there and nobody owes anything
    const fuel = 'Fuel 100.00 Paid by Ada (you), for Ada (you), Leo Edit Remove', back = 'Money back 50.00 Paid by Leo, for Ada (you) Edit Remove';
    await pay(page, 'Fuel', '100');
    await bills(tab, [fuel]);
    await button(tab, 'Add a cost').click();
    await field(tab, 'Who paid').selectOption('Leo');
    await tab.locator('#cost-with').getByLabel('Leo').uncheck();
    await pay(tab, 'Money back', '50');
    await bills(page, [fuel, back]);
    await expect(page.locator('#settled'), 'after the payback').toHaveText('All settled. Nobody owes anything.');
    await expect(page.locator('#total'), 'total').toHaveText('100.00 EUR in all, plus 50.00 from one person to another');

    // WHEN sharing fails for longer, THEN the page says when to come back; WHEN it fails once, THEN the costs join the saved entry
    await page.unroute('**/_bp/state/v1');
    for (const [times, text] of [[2, LATER], [1, '']]) {
        await app.refuse(page, '**/_bp/state/v1', { times });
        await page.reload();
        await expect(note, `note after ${times} refusals`).toHaveText(text);
    }
    await dayTwo(page, ONLY_ADA);
    await bills(page, [boat, fuel, back]);
    await expect.poll(() => saved(app), 'stored entries').toEqual([{ name: 'Ada', with: ['Zoe', 'Ida B.', 'Leo'], stops: [], costs: ['Boat 2000', 'Fuel 10000', 'Money back 5000'] }]);

    // WHEN Leo, who paid one of them, is to go, THEN the page says why he cannot and who can change that
    await send(page, PARTY, { 'Third person with you': '' }, 'Save');
    await expect(page.locator('#me-form .err'), 'reason').toHaveText('Leo is part of a cost. Whoever added it can untick Leo, change who paid or remove it.');
});

test('a browser that blocks its storage: the page says how long the trip lasts, or what saving needs, and still takes a person', async ({ app }) => {
    const page = await app.open();
    await app.withoutStorage(page);
    await expect(page.locator('#note'), 'note').toHaveText('Your trip is not saved here: it lasts until you reload.');
    await join(page, 'Ada', byMouse, '');
    await button(page, "I'm in: Picnic on the long beach").click();
    await dayTwo(page, { ...DAY_2, 'Picnic on the long beach': 'Tomás, Priya, Ada (you)' });
    await notice(page, '');

    // WHEN the page could save and only the browser's block is in the way, THEN it says so, and the name stays typed for another try
    const blocked = await app.open();
    await app.withoutCookies(blocked);
    await join(blocked, 'Ada', byMouse, 'Saving needs cookies. Allow cookies for this page, then reload.');
    await expect(blocked.locator('#join').getByLabel('Your name'), 'typed name').toHaveValue('Ada');
    await expect(button(blocked, 'Join'), 'Join').toBeEnabled();
});

// Yen have no decimals, dinars three: the example costs are the same whole number of the smallest unit.
for (const [currency, example, typed, refusal, shown] of [
    ['JPY', '13,000 JPY in all', '24.50', 'Write an amount like 2450.', '1,500'],
    ['KWD', '13.000 KWD in all', '24.5055', 'Write an amount like 2.450.', '1.500'],
]) {
    test(`a trip in ${currency} counts in the smallest unit of that money`, async ({ app }) => {
        const page = await app.open(), amount = field(page, `Amount in ${currency}`);
        await app.edited(page, 'trip', (trip) => trip.replace('"EUR"', `"${currency}"`));
        await expect(page.locator('#total'), 'total of the example').toHaveText(example);
        await join(page, 'Ada');
        await button(page, 'Add a cost').click();
        await field(page, 'What was it for?').fill('Taxi');
        // WHEN the amount has more decimals than the currency, THEN the page asks for one that fits
        await amount.fill(typed);
        await button(page, 'Save cost').click();
        await expect(page.locator('.err'), 'error under the amount').toHaveText(refusal);
        // WHEN 1,500 is typed, THEN it is read as people write that currency
        await amount.fill('1,500');
        await button(page, 'Save cost').click();
        await notice(page, `Saved: Taxi, ${shown}.`);
        expect(saved(app)[0].costs, 'stored costs').toEqual(['Taxi 1500']);
    });
}

test('an own plan shows its good stops only and no example people, one that cannot be read says so', async ({ app }) => {
    // GIVEN a real plan with a date that does not exist, a time and a day nobody can read, and example people left in it
    const plan = JSON.stringify({ title: 'Porto', start: '2027-02-30', days: 2, currency: 'EUR', example: false,
        stops: [{ id: 'a', d: 1, t: '9 am', x: 'Bridge', in: ['p1'] }, { id: 'b', d: 'two', x: 'Cellar' }, { d: 2, x: 'Tram' }, { id: 'c', d: 2, t: '08:00', x: '<b>Market</b>' }],
        people: [{ id: 'p1', name: 'Mia' }], costs: [{ id: 'k', x: 'Fuel', a: 500, by: 'p1', w: ['p1'] }] });
    const page = await app.open();
    await app.edited(page, 'trip', () => plan);
    await ready(page);
    await expect(page.locator('h1'), 'trip name').toHaveText('Porto');
    await expect(page.locator('#dates'), 'dates').toHaveText('');
    await rows('#days .stops')(page, ["Any time Bridge 0 in I'm in", "08:00 <b>Market</b> 0 in I'm in"]);
    await people(page, []);
    await expect(page.locator('#settled'), 'costs').toHaveText('No costs yet. Add the first one.');

    // WHEN a comma is missing in the settings, THEN the page says that it could not read the plan
    await app.edited(page, 'trip', () => plan.replace(',', ''));
    await expect(page.locator('#note'), 'note').toHaveText('The plan on this page could not be read.');
    await expect(page.locator('h1'), 'trip name').toHaveText('Our trip');
});

test.describe('with the settings of demo.json', () => {
    test.use({ demo: true });
    test('works inside a frame, and a visitor who sees only their own entries is told so', async ({ app }) => {
        const trip = (await app.open({ ...PHONE, framed: true })).frameLocator('iframe');
        await ready(trip);
        await app.shot('375-light-framed');
        await join(trip, 'Ada');
        await goIn(trip, 'Picnic on the long beach');
        await dayTwo(trip, { ...DAY_2, 'Picnic on the long beach': 'Tomás, Priya, Ada (you)' });
        const ben = await app.visitor('ben');
        await expect(ben.getByText('You see only your own entries here.'), 'word about the others').toBeVisible();
        await expect(ben.locator('#shown'), 'who sees an entry').toHaveText('Your name, stops and costs are saved with this page.', { useInnerText: true });
    });
});
