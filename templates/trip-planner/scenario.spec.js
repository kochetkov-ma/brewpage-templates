import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const field = (page, label) => page.getByLabel(label, { exact: true });
const imIn = (page, stop) => button(page, `I'm in: ${stop}`);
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

// The example people and their costs leave with the first real cost, the example stops stay.
const EXAMPLE_OWES = ['P Priya pays M Mia 35.00', 'T Tomás pays M Mia 10.00'];
const DAY_2 = { 'Boat to the lighthouse': 'Mia, Tomás, Priya', 'Picnic on the long beach': 'Tomás, Priya', 'Grill night in the garden': 'Mia, Tomás, Priya' };
// The stops of day 2 in their order, each with the names of who is in.
async function dayTwo(page, stops) {
    const day = page.locator('.day').nth(1);
    await expect(day.locator('.x'), 'stops of day 2').toHaveText(Object.keys(stops));
    await expect(day.locator('.names'), 'who is in').toHaveText(Object.values(stops));
    await expect(day.locator('.tag:not([hidden])'), 'marks of the three example stops').toHaveCount(3);
}

// A narrow page shows either the plan or the costs, a wide one both.
const showCosts = (page) => page.getByRole('tab', { name: 'Costs' }).click();
const byMouse = { press: (control) => control.click() }, byTouch = { press: (control) => control.tap(), showCosts };
const byKeyboard = { press: (control) => control.press('Enter'), showCosts: () => {} };

async function join(page, name, act = byMouse, says = `Welcome, ${name}!`) {
    await page.locator('#join').getByLabel('Your name').fill(name);
    await act.press(button(page, 'Join'));
    await notice(page, says);
}
// Remove asks first: the second press counts half a second later.
const sure = (page, name) => button(page, name).click().then(() => page.clock.fastForward(500)).then(() => button(page, `Sure? ${name}`).click());
const goIn = (page, stop) => imIn(page, stop).click().then(() => notice(page, `You're in: ${stop}.`));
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
        await send(page, 'Change my name or add people', { 'First person with you': 'Leo', 'Second person with you': 'Zoe' }, 'Save', act);
        await act.press(button(page, 'Add a stop'));
        await field(page, 'Day').selectOption('Day 2, Sat, May 15');
        await send(page, 'Add a stop', { 'Time (optional)': '07:15', What: 'Morning swim' }, 'Save stop', act);
        await act.press(imIn(page, 'Boat to the lighthouse'));
        await dayTwo(page, { 'Morning swim': 'Ada (you)', ...DAY_2, 'Boat to the lighthouse': 'Mia, Tomás, Priya, Ada (you)' });
        await expect(page.locator('.stop').filter({ hasText: 'Boat to the lighthouse' }).locator('.av:visible').first(), 'own letter').toHaveText('A');
        // WHEN she pays 100.00 for the three of them, THEN no cent is lost and the example costs are gone
        await act.showCosts(page);
        await owes(page, EXAMPLE_OWES);
        await pay(page, 'Fuel', '100', act);
        await notice(page, 'Saved: Fuel, 100.00.');
        await app.shot(`${width}-${theme}-done`);
        // THEN all of it is there after a reload
        await page.reload();
        await people(page, ['A Ada (you)', 'L Leo, with Ada', 'Z Zoe, with Ada']);
        await dayTwo(page, { 'Morning swim': 'Ada (you)', 'Boat to the lighthouse': 'Ada (you)', 'Picnic on the long beach': '', 'Grill night in the garden': '' });
        await act.showCosts(page);
        await owes(page, ['L Leo pays A Ada (you) 33.33', 'Z Zoe pays A Ada (you) 33.33']);
        expect(saved(app), 'stored entries').toEqual([{ name: 'Ada', with: ['Leo', 'Zoe'], stops: ['2 07:15 Morning swim'], costs: ['Fuel 10000'] }]);
    });
}

test('two people share the stops, the costs and the trip name, the author removes one of them', async ({ app }) => {
    // GIVEN Ada and Ben, who are both in for the boat
    const ada = await app.visitor('ada'), ben = await app.visitor('ben');
    for (const [page, name] of [[ada, 'Ada'], [ben, 'Ben']]) await join(page, name).then(() => goIn(page, 'Boat to the lighthouse'));
    await ben.reload();
    await dayTwo(ben, { ...DAY_2, 'Boat to the lighthouse': 'Mia, Tomás, Priya, Ada, Ben (you)' });
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    // WHEN Ben pays 30.00 for both and Ada 41.01, THEN the debt turns round, the odd cent is hers and markup is plain text
    await pay(ben, '<b>Taxi</b> &amp; tip', '30');
    await owes(ben, ['A Ada pays B Ben (you) 15.00']);
    await ada.reload();
    await pay(ada, 'Food', '41.01');
    await owes(ada, ['B Ben pays A Ada (you) 5.50']);
    await bills(ada, ['Food 41.01 Paid by Ada (you), for Ada (you), Ben Edit Remove', '<b>Taxi</b> &amp; tip 30.00 Paid by Ben, for Ada (you), Ben']);
    // WHEN Ada saves a name and a first day while Ben's form is open and he changes only the name, THEN his name and her day count
    await button(ben, 'Edit trip').click();
    await send(ada, 'Edit trip', { 'Trip name': 'Island week', 'First day': '2027-06-01' }, 'Save trip');
    await notice(ada, 'Saved: the trip.');
    await send(ben, 'Edit trip', { 'Trip name': 'Lighthouse weekend' }, 'Save trip').then(() => notice(ben, 'Saved: the trip.'));
    await ada.reload();
    await expect(ada.locator('h1'), 'trip name').toHaveText('Lighthouse weekend');
    await expect(ada.locator('#dates'), 'dates').toHaveText('Tue, Jun 1 – Thu, Jun 3, 2027');
    await goIn(ada, 'Picnic on the long beach');
    // WHEN the author looks for Ben, THEN every row carries the name the person joined with
    const author = await app.owner({ width: 375, now: Date.now() }), entries = author.locator('#owner-list li');
    const entry = (name) => new RegExp(`^${name}0 stops · 1 cost · just now · visitor \\w{6}Remove$`);
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(entries, 'all entries').toHaveText([entry('Ada'), entry('Ben')]);
    await app.shot('375-light-author');
    // WHEN Remove is pressed twice, quickly, THEN it only asks, and the question goes away again
    const remove = 'Remove the entry of Ben', stays = button(author, 'Remove the entry of Ada');
    await button(author, remove).dblclick();
    await expect(button(author, `Sure? ${remove}`), 'question').toHaveText('Sure?');
    await author.clock.fastForward(4_000);
    await expect(button(author, remove), 'button after 4 seconds').toHaveText('Remove');
    expect(saved(app).length, 'stored entries').toBe(2);
    // WHEN the answer cannot reach the server, THEN the reason stands in his row; once it can, while Ben writes a stop, only his cost goes
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.context().setOffline(true);
    await sure(author, remove);
    await expect(entries.nth(1).locator('#owner-status'), 'reason in the row').toHaveText("Couldn't reach BrewPage. Check your connection and try again.");
    await author.context().setOffline(false);
    await button(ben, 'Add a stop').click();
    await field(ben, 'What').fill('Swim');
    await sure(author, remove);
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(stays, 'the next Remove').toBeFocused();
    await expect(author.locator('h1'), 'trip name').toHaveText('Lighthouse weekend');
    await showCosts(author).then(() => owes(author, ['– Left the trip pays A Ada 20.50']));
    // WHEN Ben's page has heard it and he saves his stop, THEN he is back with that stop only, the author's list follows and keeps the focus
    await expect(ben.locator('#join'), 'Ben is off the trip').toBeVisible({ timeout: 10000 });
    await button(ben, 'Save stop').click().then(() => notice(ben, 'Saved: Swim.'));
    await stays.focus().then(() => Promise.all([author.waitForResponse(/_stats/), author.clock.fastForward(7_000)]));
    await expect(entries, 'all entries').toHaveText([/^Ada0 stops · 1 cost/, /^Ben1 stop · 0 costs/]);
    await expect(stays, 'Remove in the same row').toBeFocused();
    expect(saved(app), 'stored entries').toEqual([{ name: 'Ada', with: [], stops: [], costs: ['Food 4101'] }, { name: 'Ben', with: [], stops: ['1  Swim'], costs: [] }]);
});

test('asks for what is missing, a refused change stays typed, a saved one can be corrected and removed', async ({ app }) => {
    // WHEN the name is missing or the amount is not a number, THEN the page asks; Join carries out the press that waited for the name
    const page = await app.open({ width: 375, now: new Date('2027-05-01T12:00:00Z') }), error = page.locator('.err');
    await imIn(page, 'Sunset on the pier').click();
    await expect(page.locator('#join .err'), 'error at the name field').toHaveText('Add your name first.');
    await join(page, 'Ada', byMouse, "You're in: Sunset on the pier.");
    await send(page, 'Add a stop', { What: 'Swim' }, 'Save stop');
    await notice(page, 'Saved: Swim.');
    await showCosts(page).then(() => pay(page, 'Boat hire', 'about 30'));
    await page.reload();
    await expect(field(page, 'Amount in EUR'), 'amount after a reload').toHaveValue('about 30');
    await expect(page.locator('#solo'), 'word about the split').toHaveText('Only you can be ticked so far. Add who is missing at the top of the page. Then open this form again: what you typed is kept.');
    await button(page, 'Save cost').click();
    await expect(error, 'error under the amount').toHaveText('Write an amount like 24.50.');
    await expect(button(page, 'Add a cost'), 'quiet beside Save cost').toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await app.shot('375-light-error');
    // WHEN a name is typed in between, THEN all of it is in sight, and the cost still stands in its form
    await button(page, 'Change my name or add people').click().then(() => expect(error, 'error after the form is closed').toHaveCount(0));
    expect(await field(page, 'First person with you').evaluate((box) => { box.value = 'Grandma Rosa'; return box.scrollWidth <= box.clientWidth; }), 'the whole name fits').toBe(true);
    await button(page, 'Add a cost').click();
    await expect(field(page, 'Amount in EUR'), 'amount typed before').toHaveValue('about 30');
    await button(page, 'Cancel').click();
    // WHEN the server has no room for a stop with a new day, THEN its form is still there, in its row. The refusal is given here: a real one takes a very long plan.
    const full = { status: 413, json: { status: 413, code: 'STATE_TOO_LARGE', message: 'This is too big.' } };
    await page.route('**/trip/me', (route) => (route.request().method() === 'PUT' ? route.fulfill(full) : route.fallback()));
    app.expectError(/status of 413/);
    await page.getByRole('tab', { name: 'Plan' }).click();
    await button(page, 'Edit Swim').click();
    await field(page, 'Day').selectOption('Day 3, Sun, May 16');
    await button(page, 'Save stop').click();
    await expect(error, 'error in the form').toHaveText('Your part of the trip is full. Remove a stop or a cost to add more.');
    await expect(page.locator('.day').nth(0).getByLabel('What', { exact: true }), 'form in the row').toHaveValue('Swim');
    await expect(field(page, 'Day'), 'day in the form').toHaveValue('3');
    expect(saved(app), 'stored entries').toEqual([{ name: 'Ada', with: [], stops: ['1  Swim'], costs: [] }]);
    expect(await field(page, 'Day').evaluate((box) => { const room = box.offsetWidth; box.style.width = 'max-content'; return box.offsetWidth <= room; }), 'the longest day fits').toBe(true);
    // WHEN there is room again, THEN the stop moves to its day; the cost is saved, corrected and removed while its form is open
    await page.unroute('**/trip/me');
    await button(page, 'Save stop').click();
    await expect(page.locator('.day').nth(2).locator('.x'), 'stops of day 3').toHaveText(['Sunday market', 'Train home', 'Swim']);
    await showCosts(page).then(() => pay(page, 'Boat hire', '€ 24,50'));
    await bills(page, ['Boat hire 24.50 Paid by Ada (you), for Ada (you) Edit Remove']);
    await expect(page.locator('#settled'), 'a cost of one person').toHaveText('Nobody shares a cost yet. Add who is missing at the top of the page. Then press Edit at a cost you added and tick their name.');
    // WHEN the amount is corrected once more while its save is under way, THEN the form stays open with it, for the next save
    await page.route('**/trip/me', (route) => field(page, 'Amount in EUR').fill('1 500 EUR').then(() => route.fallback()));
    await send(page, 'Edit Boat hire', { 'Amount in EUR': '30' }, 'Save cost');
    await expect(error, 'word about the correction').toHaveText('Saved, but without your last change. Save again to keep it.');
    await page.unroute('**/trip/me');
    await button(page, 'Save cost').click();
    await bills(page, ['Boat hire 1,500.00 Paid by Ada (you), for Ada (you) Edit Remove']);
    await button(page, 'Edit Boat hire').click();
    await sure(page, 'Remove Boat hire').then(() => notice(page, 'Removed: Boat hire.'));
    await owes(page, EXAMPLE_OWES);
    // WHEN the trip is saved without a name, THEN the page asks for one; saved with two days, THEN the day of the swim comes after it. WHEN a second tab adds Leo while the form is open here, THEN Zoe comes along with him
    await send(page, 'Edit trip', { 'Trip name': '' }, 'Save trip');
    await expect(error, 'error under the name').toHaveText('Write a name for the trip.');
    await field(page, 'Number of days').selectOption('2');
    await send(page, 'Edit trip', { 'Trip name': 'Two days' }, 'Save trip');
    await expect(page.locator('.day small'), 'dates of the days').toHaveText(['Fri, May 14', 'Sat, May 15', 'Sun, May 16 · after the trip']);
    const [tab] = await Promise.all([page.waitForEvent('popup'), page.evaluate(() => { window.open(location.href); })]);
    await button(page, 'Change my name or add people').click();
    await send(tab, 'Change my name or add people', { 'First person with you': 'Leo' }, 'Save');
    await notice(tab, 'Saved: Ada, Leo.');
    await send(page, 'Change my name or add people', { 'First person with you': 'Zoe' }, 'Save');
    await people(page, ['A Ada (you)', 'L Leo, with Ada', 'Z Zoe, with Ada', 'M Mia Example', 'T Tomás Example', 'P Priya Example']);
    // WHEN both tabs save at the same moment on a slow line, THEN neither change is lost
    await page.context().route('**/trip/me', (route) => new Promise((done) => { setTimeout(done, 300); }).then(() => route.fallback()));
    await page.getByRole('tab', { name: 'Plan' }).click();
    await Promise.all([goIn(page, 'Picnic on the long beach'), goIn(tab, 'Grill night in the garden')]);
    await page.reload();
    await dayTwo(page, { ...DAY_2, 'Picnic on the long beach': 'Tomás, Priya, Ada (you)', 'Grill night in the garden': 'Mia, Tomás, Priya, Ada (you)' });
    // WHEN Ada signs in to BrewPage, THEN that opens a tab of its own; the one she came back in can close itself
    await Promise.all([page.waitForEvent('popup'), page.evaluate(() => bp.state().then((state) => state.signIn()).catch(() => {}))]);
    await Promise.all([tab.waitForEvent('close'), tab.evaluate(() => { setTimeout(() => window.close()); })]);
    // WHEN Ada leaves, THEN the example trip is back
    for (const step of [button(page, 'Change my name or add people'), page.getByText('Remove me from the trip'), button(page, 'Yes, remove me')]) await step.click();
    await people(page, ['M Mia Example', 'T Tomás Example', 'P Priya Example']);
    expect(saved(app), 'stored entries').toEqual([]);
});

test('without Page data the trip stays in this browser, two tabs of it lose nothing, and it is saved once sharing is back', async ({ app }) => {
    // GIVEN Ada, who is in for the boat with Zoe, and a copy that cannot save, where she adds Leo
    const page = await app.open({ now: Date.now() }), note = page.locator('#note');
    const add = (name, all) => send(page, 'Change my name or add people', { 'First person with you': name }, 'Save').then(() => notice(page, all));
    await join(page, 'Ada').then(() => goIn(page, 'Boat to the lighthouse')).then(() => add('Zoe', 'Saved: Ada, Zoe.'));
    await app.withoutPageData(page);
    await expect(note, 'note').toHaveText('Your trip stays in this browser only.');
    await join(page, 'Ada').then(() => add('Leo', 'Saved: Ada, Leo.'));
    const tab = await page.context().newPage(), both = ['Fuel 100.00 Paid by Ada (you), for Ada (you), Leo Edit Remove', 'Money back 50.00 Paid by Leo, for Ada (you) Edit Remove'];
    await tab.route('**/_bp/state/v1', (route) => route.fulfill({ status: 404, json: { status: 404, message: 'Not available.' } }));
    await tab.goto(page.url()).then(() => ready(tab));
    await pay(page, 'Fuel', '100');
    await bills(tab, both.slice(0, 1)).then(() => expect(tab.locator('#payback'), 'advice').toHaveText('Money paid back? Add a cost, choose who paid and tick only the person who got it.'));
    // WHEN Leo gives his half back, THEN nobody owes anything. "Add a cost" pressed again leaves the open form as it is.
    await button(tab, 'Add a cost').click().then(() => field(tab, 'Who paid').selectOption('Leo'));
    await tab.locator('#cost-with').getByLabel('Leo').uncheck();
    await pay(tab, 'Money back', '50');
    await bills(page, both);
    await expect(page.locator('#settled'), 'after the payback').toHaveText('All settled. Nobody owes anything.');
    await expect(page.locator('#total'), 'total').toHaveText('100.00 EUR in all, plus 50.00 from one person to another');
    // WHEN the server fails twice, THEN the page says that a reload may help; WHEN it fails once, THEN nobody notices.
    // WHEN saving the costs fails there and Ada goes on, THEN they join the saved entry at her next visit
    let fails = 2, refused = 1;
    app.expectError(/status of 503/);
    await page.route('**/_bp/state/v1', (route) => (fails-- > 0 ? route.fulfill({ status: 503, body: 'busy' }) : route.continue()));
    await page.reload();
    await expect(note, 'note').toHaveText('Sharing is not available right now. Reload the page or try again later. Until then your trip is kept in this browser.');
    fails = 1;
    await page.route('**/trip/me', (route) => (route.request().method() === 'PUT' && refused-- > 0 ? route.fulfill({ status: 503, body: 'busy' }) : route.fallback()));
    await page.reload();
    await expect(note, 'note').toBeHidden();
    await goIn(page, 'Picnic on the long beach').then(() => page.reload());
    await bills(page, both);
    await dayTwo(page, { 'Boat to the lighthouse': 'Ada (you)', 'Picnic on the long beach': 'Ada (you)', 'Grill night in the garden': '' });
    expect(saved(app), 'stored entries').toEqual([{ name: 'Ada', with: ['Zoe', 'Leo'], stops: [], costs: ['Fuel 10000', 'Money back 5000'] }]);
    // WHEN the fuel goes, THEN the focus and the place on the screen stay beside it, and Leo, who paid the cost that is left, cannot go
    await sure(page, 'Remove Fuel').then(() => notice(page, 'Removed: Fuel.'));
    await expect(button(page, 'Remove Money back'), 'the next Remove').toBeFocused();
    await expect(button(page, 'Remove Money back'), 'the next Remove').toBeInViewport({ ratio: 1 });
    await send(page, 'Change my name or add people', { 'Second person with you': '' }, 'Save');
    await expect(page.locator('#me-form .err'), 'reason').toHaveText('Leo is part of a cost, so this name can change but not go.');
});

test.describe('with the settings of demo.json', () => {
    test.use({ demo: true });
    test('works inside a frame, and a visitor who sees only their own entries is told so', async ({ app }) => {
        const trip = (await app.open({ width: 375, framed: true })).frameLocator('iframe');
        await ready(trip).then(() => app.shot('375-light-framed'));
        await join(trip, 'Ada').then(() => goIn(trip, 'Picnic on the long beach'));
        await dayTwo(trip, { ...DAY_2, 'Picnic on the long beach': 'Tomás, Priya, Ada (you)' });
        const ben = await app.visitor('ben');
        await expect(ben.getByText('You see only your own entries here.'), 'word about the others').toBeVisible();
        await expect(ben.locator('#shown'), 'who sees an entry').toHaveText('Your name, stops and costs are saved with this page.', { useInnerText: true });
        expect(saved(app), 'stored entries').toEqual([{ name: 'Ada', with: [], stops: [], costs: [] }]);
    });
});
