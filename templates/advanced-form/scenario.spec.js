import { expect, matrix, test } from '../../tests/fixtures.js';

const phone = { width: 375, theme: 'light', reducedMotion: true };
const NOBODY = 'No responses yet. Be the first!', SHOP = "Rosa's Corner Bakery", TIP = 'Go early for warm bread.';
const MINUTES = 'Minutes to get there (optional)', ONE_TIP = 'One tip for a first-time visitor (optional)', OFTEN = 'How often do you go?';
const OWN = '**/answers/me', PING = '**/_bp/state/v1';
// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true }), field = (page, label) => page.getByLabel(label, { exact: true });
const notice = (page, text) => expect(page.locator('#status'), 'notice').toHaveText(text);
const stored = (app) => app.entries('answers').map((entry) => entry.value);
const tap = async (page, ...names) => { for (const name of names) await button(page, name).or(field(page, name)).tap(); };
// Send is enabled once the page can save, even while step 1 hides it.
async function ready(page, total) {
    await expect(page.locator('#send'), 'page is ready').toBeEnabled();
    await expect(page.locator('#total'), 'answers so far').toHaveText(total);
}

// Touch and keyboard give the same answers; only the pin lands elsewhere, and one shop is closed on Sundays.
const answer = ([a, x, y], name = SHOP) => ({ v: 1, name, type: 'bakery', look: 'awning', place: { a, x, y }, sunday: true, often: 'weekly',
    buys: ['bread', 'cheese'], why: ['quality'], time: '08:15', minutes: 7, busy: 75, stars: '5', recommend: '9', tip: TIP });
const shows = (box, place, name = SHOP, sunday = 'Open') => expect(box.locator('dd'), 'every answer').toHaveText([name, 'Bakery', 'Striped awning',
    place, sunday, 'About once a week', 'Bread Cheese', 'Quality', '8:15 AM', '7 min', 'Busy', '★★★★★ 5 of 5, Excellent', '9 of 10', TIP],
{ useInnerText: true });
const byTouch = {
    async shop(page, name) {
        await field(page, 'Shop name').fill(name);
        await page.getByLabel('Map of Brewhaven').tap({ position: { x: 130, y: 100 } });
        await tap(page, 'Bakery', 'Striped awning', 'Open', 'Next');
    },
    async visits(page) {
        await field(page, OFTEN).selectOption('About once a week');
        await tap(page, 'Bread', 'Cheese', 'Quality', '5 stars, excellent', '9 of 10');
        const typed = { 'Usual time you go (optional)': '08:15', [MINUTES]: '7', 'How busy is it when you go? (optional)': '75', [ONE_TIP]: TIP };
        for (const [label, value] of Object.entries(typed)) await field(page, label).fill(value);
    },
    async send(page) {
        for (const apple of await button(page, 'Apple').all()) await apple.tap();
        await tap(page, 'Send answers');
    },
    pin: ['a08', 261, 200], place: '4 Market Square', sunday: 'Open',
    names: { act: 'tap', at: [[80, 92, 'Near 12 Market Street'], [75, 118, 'Near 9 Bakers Row'], [255, 107, 'Near 3 Copper Street']] },
};
// Text in quotes is typed, every other word is a key: Enter picks a choice or the one match and sends nothing, arrows move the pin.
const press = (keys) => async (page) => {
    for (const [key, text] of keys.matchAll(/"([^"]+)"|\S+/g)) await (text ? page.keyboard.type(text) : page.keyboard.press(key));
};
const byKeyboard = {
    // Enter in the middle of the name: the cursor stays in the line.
    shop: press(`Tab Tab Tab "Rosa's" Enter " Corner Bakery" Tab Space Tab Enter
        Tab "12 mar" Enter Tab ArrowRight Shift+ArrowUp Tab Tab Space Tab Enter`),
    // Enter in the closed list: a Mac does nothing, other computers open it, so Escape follows.
    visits: press(`Tab "About" Enter Escape Tab "bread" Enter ControlOrMeta+a "cheese" Enter Tab Tab Tab Tab Tab Space Tab Tab Tab Tab Tab Tab "0815AM"
        Tab Tab "7" Enter Tab ArrowRight ArrowRight ArrowRight ArrowRight ArrowRight Tab Tab Space ArrowLeft Tab Space ArrowLeft ArrowLeft Tab "${TIP}"`),
    send: press('Tab Space Tab Tab Space Tab Tab Tab Space Tab Tab Enter'),
    pin: ['a09', 49, 180], place: 'Near 12 Market Street', sunday: 'Closed',
    names: { act: 'click', at: [[130, 197, 'Near 12 Market Street'], [130, 251, 'Near 9 Bakers Row'], [69, 232, 'Near 7 Station Road']] },
};
async function fillAndSend(page, by, name = SHOP) {
    await by.shop(page, name);
    await expect(page.getByRole('heading', { name: 'Step 2 of 2: Your visits' }), 'second step').toBeFocused();
    await by.visits(page);
    await expect(page.locator('#prog-t'), 'progress').toHaveText('7 of 7 required questions');
    await by.send(page);
}

for (const { width, theme, act: by } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: both steps are answered, sent and still there after a reload`, async ({ app }) => {
        const page = await app.open({ width, theme });
        await ready(page, NOBODY);
        await app.shot(`${width}-${theme}-start`);
        // WHEN the names on the map are pressed, THEN each gives an address of its own street, after a reload too
        const place = field(page, 'Where would it be in Brewhaven? (optional)');
        for (const [x, y, address] of by.names.at) {
            await page.getByLabel('Map of Brewhaven')[by.names.act]({ position: { x, y } });
            await expect(place, 'address').toHaveValue(address);
        }
        await page.reload();
        await expect(place, 'address').toHaveValue(by.names.at.at(-1)[2]);
        await fillAndSend(page, by);
        await notice(page, 'Thanks! Your answers are saved.');
        await expect(page.getByRole('heading', { name: 'Your answers' }), 'result').toBeFocused();
        await expect(page.locator('#fireworks'), 'fireworks are over').toHaveCount(0);
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await shows(page.locator('#answers'), by.place, SHOP, by.sunday);
        await expect(page.locator('#total'), 'answers so far').toHaveText('1 response so far');
        expect(stored(app), 'stored answers').toEqual([{ ...answer(by.pin), sunday: by.sunday === 'Open' }]);
    });
}

test('two visitors answer, change and delete, one of them in a frame; the author removes an answer', async ({ app }) => {
    // GIVEN Ada sent her answers, WHEN Ben opens the page inside a frame, THEN he sees only that somebody did
    const ada = await app.visitor('ada', phone);
    await fillAndSend(ada, byTouch, "Ada's Bakery");
    const outer = await app.visitor('ben', { ...phone, framed: true }), ben = outer.frameLocator('iframe');
    await ready(ben, '1 response so far');
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await app.shot('375-light-framed');
    // WHEN the server refuses his answers, THEN the reason stands beside Send
    await app.refuse(outer, OWN, { method: 'PUT', status: 429, json: { message: 'Too many tries. Wait a minute.' } });
    await fillAndSend(ben, byTouch, "Ben's Books");
    await expect(ben.locator('#form > .err'), 'reason').toHaveText('Too many tries. Wait a minute.');
    // WHEN he comes back on a slow line, THEN no form is seen until his entry is read, then all is there, the basket too
    const found = await app.hold(outer, OWN);
    await outer.reload();
    await expect(ben.locator('#form'), 'form').toBeHidden();
    found();
    await tap(ben, 'Send answers');
    await shows(ben.locator('#answers'), byTouch.place, "Ben's Books");
    await expect(ben.locator('#answers').getByRole('button'), 'one way into each step').toHaveText(['Edit', 'Edit', 'Delete my answers']);
    // WHEN he starts a change, reloads and his answers cannot be read, THEN no empty form stands there
    await tap(ben, 'Edit your shop');
    await field(ben, 'Shop name').fill('Another shop');
    await app.refuse(outer, OWN, { json: { message: 'The server is busy.' } });
    await outer.reload();
    await expect(ben.locator('#note, #flow').filter({ visible: true }), 'reason, no form')
        .toHaveText(["Saved answers couldn't be loaded: The server is busy. Reload the page to try again."]);
    // WHEN they can be read again and he cancels, THEN the change had been kept and the sent answers stand
    await outer.reload();
    await expect(field(ben, 'Shop name'), 'last typed word').toHaveValue('Another shop');
    await tap(ben, 'Cancel');
    await outer.reload();
    await shows(ben.locator('#answers'), byTouch.place, "Ben's Books");
    // WHEN he updates on the first step to a kind the form does not list, THEN it counts
    const tab = await app.visitor('ben', phone), twin = await app.tab(tab);
    for (const each of [tab, twin]) await shows(each.locator('#answers'), byTouch.place, "Ben's Books");
    await tap(ben, 'Edit your shop');
    await expect(ben.getByText('Your sent answers stay until you update them.'), 'the way back').toBeInViewport({ ratio: 1 });
    await tap(ben, 'Another kind', 'Update my answers');
    await notice(ben, 'Your answers are updated.');
    await expect(ben.locator('#answers > :last-child li').filter({ hasNotText: '(0%)' }), 'shops by kind')
        .toHaveText(['Bakery1 (50%)', 'Another kind1 (50%)']);
    // WHEN two older tabs save at once and one reply is lost, THEN all changes are kept; nothing can be typed meanwhile
    await app.lose(tab, OWN, { method: 'PUT' });
    const send = await app.hold(tab, OWN, { method: 'PUT' });
    await tap(tab, 'Edit your visits');
    await field(tab, ONE_TIP).fill('Ask for Ben.');
    await tap(tab, 'Update my answers');
    await notice(tab, 'Saving...');
    await field(tab, MINUTES).press('5');
    await expect(field(tab, MINUTES), 'minutes during the save').toHaveValue('7');
    await tap(twin, 'Edit your visits');
    await field(twin, MINUTES).fill('9');
    await tap(twin, 'Update my answers');
    send();
    for (const each of [tab, twin]) await notice(each, 'Your answers are updated.');
    // The map is smaller in a frame, so the same tap is another point.
    const bens = { ...answer(['a08', 268, 205], "Ben's Books"), type: 'other', minutes: 9, tip: 'Ask for Ben.' };
    expect(stored(app), 'stored answers').toEqual([answer(byTouch.pin, "Ada's Bakery"), bens]);
    // WHEN the author comes hours later, THEN there are totals, each with its base, and every answer, the newest first
    const author = await app.owner({ ...phone, now: Date.now() + 5 * 3600e3 });
    const rows = author.locator('#owner-rows summary');
    await expect(rows, 'answers').toHaveText([/^Ben's BooksAnother kind4 Market Square.+visitor \w{6}$/, /^Ada's BakeryBakery4 Market Square.+visitor \w{6}$/]);
    await expect(author.locator('.glance li, .facts li'), 'totals').toHaveText(['2Responses', '5.0Average rating★★★★★ of 5',
        '100%Would recommendpicked 9 or 10', '100%Optional questions answered', '1Updated after sending',
        'Open on Sundays, 2 of 2 who answered: 100%', 'How busy on average, 2 answers: Busy']);
    await app.shot('375-light-author');
    // WHEN the author opens Ada's answers and Remove cannot reach the server, THEN the reason stands below the button
    await rows.last().tap();
    await shows(author.locator('#owner-rows'), byTouch.place, "Ada's Bakery");
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.context().setOffline(true);
    await tap(author, 'Remove this response', 'Yes, remove');
    await expect(author.locator('#owner-rows').getByText("Couldn't reach BrewPage. Check your connection and try again."), 'reason in the row')
        .toBeInViewport({ ratio: 1 });
    // WHEN the connection is back and the author presses again, THEN only Ben's are left
    await author.context().setOffline(false);
    await tap(author, 'Yes, remove');
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(rows, 'the one row that is left').toBeFocused();
    expect(stored(app), 'stored answers').toEqual([bens]);
    // WHEN Ben deletes his own, THEN the author's list follows by itself, Ada finds an empty form, although saving fails once
    await tap(ben, 'Delete my answers', 'Yes, delete');
    await notice(ben, 'Your answers are deleted.');
    await expect(author.getByText("No responses yet. Share the page's link: every response shows up here."), 'empty list').toBeVisible({ timeout: 10_000 });
    await app.refuse(ada, PING);
    await ada.reload();
    await ready(ada, NOBODY);
    await expect(field(ada, 'Shop name'), 'empty form').toHaveValue('');
});

test('every gap is named at its place, optional answers may stay empty; a copy that cannot save hides the form', async ({ app }) => {
    const page = await app.open(phone), other = await app.tab(page);
    const named = (gaps) => expect(page.locator('#errors li, .f .err:visible'), 'gaps on top, then at the fields').toHaveText([...gaps, ...gaps]);
    const place = field(page, 'Where would it be in Brewhaven? (optional)');
    const gaps = ["Tell us the shop's name.", 'Pick the kind of shop.', 'Pick the shopfront that looks most like it.'];
    await tap(page, 'Next');
    await named(gaps);
    await app.shot('375-light-error');
    // WHEN a line of the list is pressed out of a name just typed, THEN it leads to its own field, and Next brings a shorter list
    await field(page, 'Shop name').fill(SHOP);
    await button(page, gaps[1]).click({ delay: 50 });
    await expect(field(page, 'Bakery'), 'the kind of shop').toBeFocused();
    // WHEN a street with several addresses is left for the map, THEN the reason stands there at once, before Next is pressed
    const which = 'Choose an address from the suggestions, tap the map, or leave it empty.';
    await place.fill('Market Street');
    await place.press('Tab');
    await expect(page.locator('.f .err:visible').filter({ hasText: which }), 'reason under the field').toBeInViewport({ ratio: 1 });
    await tap(page, 'Next');
    await named([...gaps.slice(1), which]);
    // WHEN the place is emptied, "Open" is pressed twice, another tab gets a name and this one is reloaded, THEN this one has its own answers
    await place.fill('');
    await tap(page, 'Bakery', 'Striped awning', 'Open', 'Open', 'Next');
    await field(other, 'Shop name').fill('Typed later');
    await page.reload();
    await expect(field(page, 'Shop name'), 'own name').toHaveValue(SHOP);
    // WHEN only the basket is empty, THEN its reason stands there and the first apple is next
    await field(page, OFTEN).selectOption('About once a week');
    // WHEN chips are picked, THEN none of them moves
    const chips = () => page.locator('.chips label:visible').evaluateAll((all) => all.map((el) => [el.offsetLeft, el.offsetTop, el.offsetWidth]));
    const before = await chips();
    await tap(page, 'Flowers', 'Plants');
    expect(await chips(), 'places of the chips').toEqual(before);
    await tap(page, 'Flowers', 'Plants', 'Something else', '5 stars, excellent', '9 of 10', 'Send answers');
    await expect(page.locator('.err:visible'), 'reason').toHaveText('Fill the basket with the three apples first.');
    await expect(button(page, 'Apple').first(), 'first apple').toBeFocused();
    // WHEN it is full and the slider is cleared, THEN the answers are sent; what was emptied or pressed twice is no answer
    await field(page, 'How busy is it when you go? (optional)').fill('75');
    await tap(page, 'Clear how busy it is');
    await byTouch.send(page);
    await expect(page.locator('#answers dt:text-matches("^(Place|Sundays|Buys|How busy)$") + dd'), 'place, Sundays, other goods, slider')
        .toHaveText(['Not answered', 'Not answered', 'Something else', 'Not answered']);
    // WHEN the other tab is reloaded, THEN the sent answers fill what was not typed there
    await other.reload();
    await expect(field(other, 'Bakery'), 'sent kind').toBeChecked();
    // GIVEN a pin at the very edge of the map, as earlier versions stored it, WHEN another browser updates without a change, THEN it stays
    await page.evaluate((value) => fetch('/_bp/dev/api/entry', { method: 'POST', body: JSON.stringify({ list: 'answers', key: 'me', as: { name: 'ada' }, value }) }),
        { ...stored(app)[0], place: { a: 'a01', x: 8, y: 8 } });
    const sent = app.entries('answers'), again = await app.visitor('ada', phone);
    await tap(again, 'Edit your shop', 'Update my answers');
    await notice(again, 'Nothing changed.');
    expect(app.entries('answers'), 'stored answers').toEqual(sent);
    // WHEN Edit or Delete is pressed twice, THEN the second press picks nothing in the form and deletes nothing
    await button(page, 'Edit your shop').dblclick();
    await expect(field(page, 'Bakery'), 'sent kind').toBeChecked();
    await tap(page, 'Update my answers');
    await notice(page, 'Nothing changed.');
    await other.reload();
    await expect(field(other, 'Shop name'), 'typed name').toHaveValue('Typed later');
    // Near the lower window edge the page scrolls to the question, so it comes under the pointer.
    const remove = button(page, 'Delete my answers');
    await remove.evaluate((el) => { const { top, height } = el.getBoundingClientRect(); scrollBy(0, top + height / 2 - innerHeight + 38); });
    await remove.dblclick();
    for (const name of ['Yes, delete', 'Keep them']) await expect(button(page, name), 'question').toBeInViewport({ ratio: 1 });
    await expect(button(page, 'Keep them'), 'the safe answer').toBeFocused();
    expect(stored(app).map((value) => value.name), 'stored answers').toEqual([SHOP]);
    // WHEN this tab deletes, THEN what was typed in the other one is still there, for a new visit too
    await tap(page, 'Yes, delete');
    await notice(page, 'Your answers are deleted.');
    await page.reload();
    await expect(field(page, 'Shop name'), 'typed name').toHaveValue('Typed later');
    // WHEN saving is out, or the page is a copy that cannot save, THEN it says which of both instead of inviting
    const says = (text) => expect(page.locator('#note, .lead, #flow, #privacy').filter({ visible: true }), 'reason, no invitation, no form').toHaveText([text]);
    await app.refuse(page, PING, { times: 2 });
    await page.reload();
    await says('Sending answers is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await says('This copy does not collect answers.');
});

test('a browser that blocks cookies: the page says what sending needs, and the answers stay in the form', async ({ app }) => {
    const page = await app.open(phone);
    await app.withoutCookies(page);
    await ready(page, NOBODY);
    await expect(page.getByText('This browser keeps no draft: a reload empties the form. If it blocks cookies, allow them first: sending needs them.'),
        'said before anything is typed').toBeInViewport({ ratio: 1 });
    await fillAndSend(page, byTouch);
    await expect(page.locator('.err:visible'), 'reason').toHaveText('Saving needs cookies. Allow cookies for this page, then reload.');
    await expect(button(page, 'Send answers'), 'Send').toBeEnabled();
    await expect(field(page, ONE_TIP), 'typed tip').toHaveValue(TIP);
});

test('the author pages through many answers', async ({ app }) => {
    // GIVEN 120 answers, written through the local server; the page reads 100 at a time and lists 20; ten say something about Sundays
    const author = await app.owner({ width: 1280 });
    await author.evaluate(async () => {
        const value = (n) => ({ v: 1, name: `Shop ${n}`, type: 'books', ...(n > 110 && { sunday: n > 115 }) });
        const body = (n) => JSON.stringify({ list: 'answers', key: 'me', as: { name: `v${n}` }, value: value(n) });
        for (let n = 1; n <= 120; n++) await fetch('/_bp/dev/api/entry', { method: 'POST', body: body(n) });
    });
    await author.reload();
    const names = author.locator('#owner-rows .c0'), all = Array.from({ length: 120 }, (_, i) => `Shop ${120 - i}`);
    for (const count of [20, 40, 60, 80, 100]) {
        await expect(names, 'rows').toHaveCount(count);
        await button(author, 'Show more').click();
    }
    await expect(names, 'all, the newest first').toHaveText(all);
    await expect(button(author, 'Show more'), 'nothing more').toBeHidden();
    await expect(author.locator('.facts'), 'share of the ten').toHaveText('Open on Sundays, 5 of 10 who answered: 50%');
    // WHEN a Refresh has its answer while a Remove is on its way, THEN that row alone goes, the next one has the focus
    const release = await app.hold(author, '**/answers/_id/*'), status = author.locator('#owner-status');
    await author.locator('#owner-rows summary').nth(87).click();
    for (const name of ['Remove this response', 'Yes, remove', 'Refresh']) await button(author, name).click();
    await expect(status, 'the list is read').toHaveText(/^Up to date/);
    release();
    await expect(status, 'answer to Remove').toHaveText('Removed.');
    await expect(names, 'all but one').toHaveText(all.toSpliced(87, 1));
    await expect(author.locator('#owner-rows summary').nth(87), 'the next row').toBeFocused();
});
