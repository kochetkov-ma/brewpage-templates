import { mock } from 'node:test';
import { expect, matrix, test } from '../../tests/fixtures.js';

// A Thursday: the next week starts on December 28.
const PHONE = { width: 375, now: new Date('2026-12-24T10:00:00Z') };
const SERVER_CODE = '**/_bp/lambda/v1/book', LIST = /_bp\/state\/v1\/slots\?/;
const TIMES = ['Monday', 'Wednesday', 'Friday'].flatMap((day) => ['10:00', '13:00', '16:00'].map((hour) => [day, hour]));
const DATES = { Monday: 'December 28', Wednesday: 'December 30', Friday: 'January 1' };

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const time = (page, day, hour) => page.getByRole('group', { name: day }).getByRole('radio', { name: hour });
const booked = (app) => app.entries('slots').map(({ key }) => key);
// The words that invite to book and the form that takes a name.
const invitation = (page) => page.locator('#ask, #who').filter({ visible: true });

// The server code runs in this process when its zone is UTC, and reads the same day as the page.
const { TZ } = process.env;
test.beforeEach(() => { process.env.TZ = 'UTC'; mock.timers.enable({ apis: ['Date'], now: PHONE.now }); });
test.afterEach(() => { mock.timers.reset(); if (TZ) process.env.TZ = TZ; else delete process.env.TZ; });

// Book stays disabled until taken times can be read, so "enabled" means the page is ready.
async function book(page, day, hour, name) {
    await expect(button(page, 'Book'), 'page is ready').toBeEnabled();
    await time(page, day, hour).check();
    await page.getByLabel('Your name').fill(name);
    await button(page, 'Book').click();
}

async function bookAnother(page, ...booking) {
    await button(page, 'Book another time').click();
    await book(page, ...booking);
}

// All nine times as the visitor reads them; `gone` names the others: { 'Friday 10:00': 'Taken' }.
async function times(page, free, gone = {}) {
    await expect(page.locator('#count'), 'free times').toHaveText(free);
    const labels = TIMES.map(([day, hour]) => [hour, gone[`${day} ${hour}`]].filter(Boolean).join(' '));
    await expect(page.locator('.days label'), 'times').toHaveText(labels, { useInnerText: true });
}

// The card in place of the form: every time booked in this browser, each with its day.
async function card(page, own, dates = DATES) {
    await expect(page.getByRole('heading', { name: 'Booked for you' }), 'confirmation').toBeVisible();
    await expect(page.locator('#done-time > *'), 'own times').toHaveText(own.map((when) => `${when}${dates[when.split(',')[0]]}, UTC`));
    await expect(invitation(page), 'invitation and form').toHaveCount(0);
}

// The list as an older copy filled it: times were booked without their week.
const older = (page) => page.route(LIST, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replaceAll('2026-12-28_', '') });
});

const byTouch = (page) => book(page, 'Wednesday', '13:00', '  Ada   Lovelace ');
// The nine times are one group: one Tab enters it, arrows go through Monday to Wednesday, the next Tab is the name.
const byKeyboard = async (page) => {
    await page.getByRole('link', { name: 'Brew Lambda' }).focus();
    for (const key of ['Tab', ...Array(4).fill('ArrowDown'), 'Tab', ...'  Ada   Lovelace ', 'Enter']) await page.keyboard.press(key);
};

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: a time is booked, the author gets a message, the visitor finds it again`, async ({ app }) => {
        // GIVEN a week nobody has booked
        const page = await app.open({ ...PHONE, width, theme });
        await expect(button(page, 'Book'), 'page is ready').toBeEnabled();
        await times(page, '9 of 9 free');
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor picks Wednesday, 13:00 and leaves a name
        await act(page);

        // THEN the page confirms it, and only the author's message has the name, not the list of times
        await card(page, ['Wednesday, 13:00']);
        await expect(page.getByRole('heading', { name: 'Booked for you' }), 'where the keyboard goes on').toBeFocused();
        await app.shot(`${width}-${theme}-done`);
        const text = 'Ada Lovelace, Wednesday, 13:00, December 30', link = new URL('/', page.url()).href;
        expect(app.notices(), 'messages to the author').toEqual([{ title: 'New booking', text, link, channels: ['telegram', 'email'] }]);
        const stored = app.entries('slots').map(({ key, value }) => ({ key, value }));
        expect(stored, 'stored times').toEqual([{ key: '2026-12-28_wed-13', value: { taken: true } }]);

        // WHEN they come back later, THEN the page still tells them which time is theirs, also among the free ones
        await page.reload();
        await card(page, ['Wednesday, 13:00']);
        await button(page, 'Book another time').click();
        await times(page, '8 of 9 free', { 'Wednesday 13:00': 'Yours' });
    });
}

test('visitors want the same times: each goes to one of them, the author frees one, whoever had it reads so', async ({ app }) => {
    // GIVEN Ben presses Book on Monday, 10:00, and his request is still on its way
    const ben = await app.visitor('ben', PHONE), arrives = await app.hold(ben, SERVER_CODE);
    await book(ben, 'Monday', '10:00', 'Ben');

    // WHEN Ada books the same time meanwhile, THEN she has it and Ben is led to another one
    const ada = await app.visitor('ada', PHONE), adasTab = await app.tab(ada);
    await book(ada, 'Monday', '10:00', 'Ada');
    await card(ada, ['Monday, 10:00']);
    arrives();
    await expect(ben.locator('.err'), 'error under the times').toHaveText('Just taken. Pick another time.');
    await times(ben, '8 of 9 free', { 'Monday 10:00': 'Taken' });
    await book(ben, 'Friday', '16:00', '\u039d\u03af\u03ba\u03bf\u03c2');
    await card(ben, ['Friday, 16:00']);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    const messages = ['Ada, Monday, 10:00, December 28', '\u039d\u03af\u03ba\u03bf\u03c2, Friday, 16:00, January 1'];
    expect(app.notices().map(({ text }) => text), 'messages to the author').toEqual(messages);

    // WHEN the author opens the page, THEN both times are listed, the newest booking first
    const author = await app.owner(PHONE), rows = author.locator('#owner-list li');
    const monday = 'Monday, 10:00Dec 28, booked Dec 24Remove', friday = 'Friday, 16:00Jan 1, booked Dec 24Remove';
    await expect(rows, 'booked times').toHaveText([friday, monday]);
    await app.shot('375-light-author');

    // WHEN Ada books in her other tab, THEN both times are hers; the author's list follows and the focus stays on the same Remove
    await rows.last().getByRole('button').focus();
    await book(adasTab, 'Wednesday', '10:00', 'Ada');
    await card(adasTab, ['Monday, 10:00', 'Wednesday, 10:00']);
    await author.clock.fastForward('00:30');
    await expect(rows, 'booked times').toHaveText(['Wednesday, 10:00Dec 30, booked Dec 24Remove', friday, monday]);
    await expect(rows.last().getByRole('button'), 'Remove of the same time').toBeFocused();

    // WHEN Ada leaves and the author removes Monday, after a slip and a lost connection, THEN only that time is free again
    await adasTab.close();
    await ada.goto('about:blank');
    await app.nearlyRemoveRow(author, rows.last());
    await app.removeRow(author, rows.last());
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed. The time is free again.');
    await times(author, '7 of 9 free', { 'Wednesday 10:00': 'Taken', 'Friday 16:00': 'Taken' });

    // WHEN Ben books it before Ada comes back, THEN she reads that it is no longer hers
    await bookAnother(ben, 'Monday', '10:00', 'Ben');
    await card(ben, ['Monday, 10:00', 'Friday, 16:00']);
    await ada.goBack();
    await card(ada, ['Wednesday, 10:00']);
    const lost = 'No longer booked for you: Monday, 10:00 on December 28.';
    await expect(ada.locator('#done .err'), 'what happened to her time').toHaveText(lost);

    // WHEN she picks one more time, reloads instead of booking it, and Ben books all that is left, THEN her card says nothing about it
    await button(ada, 'Book another time').click();
    await time(ada, 'Friday', '13:00').check();
    await ada.reload();
    const left = [['Monday', '13:00'], ['Monday', '16:00'], ['Wednesday', '13:00'], ['Wednesday', '16:00'], ['Friday', '10:00'], ['Friday', '13:00']];
    for (const when of left) await bookAnother(ben, ...when, 'Ben');
    await expect(ben.locator('#done-time > *'), 'own times').toHaveCount(8);
    await ada.clock.fastForward('00:30');
    for (const page of [ben, ada]) await expect(button(page, 'Book another time'), 'way to a tenth time').toBeHidden();
    await card(ada, ['Wednesday, 10:00']);
    await expect(ada.locator('#status'), 'notice').toHaveText('');

    // THEN the next visitor is asked for nothing
    const cleo = await app.visitor('cleo', PHONE);
    await times(cleo, 'All times are taken', Object.fromEntries(TIMES.map((when) => [when.join(' '), 'Taken'])));
    await expect(invitation(cleo), 'invitation and form').toHaveCount(0);

    // WHEN the author removes one more and Cleo books that time before the answer to Remove is back, THEN the author reads that it is still taken
    const answers = await app.hold(author, /_bp\/state\/v1\/slots\//, { method: 'DELETE', answer: true });
    await author.clock.fastForward('00:30');
    await expect(rows, 'booked times').toHaveCount(9);
    await app.removeRow(author, rows.filter({ hasText: 'Friday, 13:00' }));
    await expect.poll(() => booked(app), 'stored times').not.toContain('2026-12-28_fri-13');
    await cleo.reload();
    await book(cleo, 'Friday', '13:00', 'Cleo');
    await card(cleo, ['Friday, 13:00']);
    answers();
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Someone booked this time again, so it is still taken.');
    await expect(author.locator('#count'), 'free times').toHaveText('All times are taken');
});

test('a time booked on an older copy, which kept no week, stays with its visitor and its day', async ({ app }) => {
    const page = await app.open(PHONE), author = await app.owner(PHONE);
    await book(page, 'Wednesday', '13:00', 'Ada');
    await card(page, ['Wednesday, 13:00']);
    await page.evaluate(() => localStorage.setItem('booking:mine', localStorage.getItem('booking:mine').replace('2026-12-28_', '')));
    for (const tab of [page, author]) {
        await older(tab);
        await tab.reload();
    }
    await card(page, ['Wednesday, 13:00']);
    await button(page, 'Book another time').click();
    await times(page, '8 of 9 free', { 'Wednesday 13:00': 'Yours' });
    await expect(author.locator('#owner-list li'), 'booked times').toHaveText(['Wednesday, 13:00Dec 30, booked Dec 24Remove']);
});

test('inside a frame, left open into a new week: the page shows that week before it books', async ({ app }) => {
    // GIVEN Sunday, a minute before midnight, and a booking for the week that is about to begin
    const now = new Date('2026-12-27T23:59:00Z');
    mock.timers.setTime(+now);
    const page = await app.open({ width: 375, framed: true, now }), booking = page.frameLocator('iframe');
    await times(booking, '9 of 9 free');
    await app.shot('375-light-framed');
    await book(booking, 'Monday', '10:00', 'Ada');

    // WHEN it turns Monday behind a picked time, THEN the page shows the week after and says so; Book gives a time of that week
    await button(booking, 'Book another time').click();
    await times(booking, '8 of 9 free', { 'Monday 10:00': 'Yours' });
    await time(booking, 'Friday', '10:00').check();
    mock.timers.setTime(+now + 120_000);
    await page.clock.fastForward('02:00');
    await booking.locator('body').dispatchEvent('visibilitychange');
    await times(booking, '9 of 9 free');
    await expect(booking.locator('.err'), 'notice').toHaveText('A new week has begun. Check the date, then press Book.');
    await expect(booking.locator('#week'), 'week of the times').toHaveText('Next week, from Monday, January 4. Times are in UTC.');
    await button(booking, 'Book').click();
    await card(booking, ['Monday, 10:00', 'Friday, 10:00'], { Monday: 'December 28', Friday: 'January 8' });
    expect(booked(app), 'stored times').toEqual(['2026-12-28_mon-10', '2027-01-04_fri-10']);
});

test('says why a time is not booked, when it may be booked, and when the author did not get the name', async ({ app }) => {
    // WHEN no time is picked or no name typed, THEN the page asks for it
    const page = await app.open(PHONE), error = page.locator('.err'), name = page.getByLabel('Your name');
    await button(page, 'Book').click();
    await expect(error, 'no time picked').toHaveText('Pick a free time first.');
    await app.shot('375-light-error');
    for (const text of ['   ', 'A'.repeat(61)]) {
        await book(page, 'Friday', '10:00', text);
        await expect(error, `error for ${text.length} characters`).toHaveText('Enter your name, up to 60 characters.');
        await expect(name, 'field to correct').toBeFocused();
    }

    // WHEN the page is opened again before Book, THEN the time and the name are still there
    await name.fill('Ada');
    await page.reload();
    await expect(time(page, 'Friday', '10:00'), 'picked time').toBeChecked();
    await expect(name, 'name').toHaveValue('Ada');

    // WHEN the clock of a device is a week ahead, THEN the server code gives no time of that week
    const early = await app.visitor('ben', { ...PHONE, now: new Date('2026-12-31T10:00:00Z') });
    await book(early, 'Friday', '10:00', 'Ben');
    const wrongWeek = 'These times are not for next week. Check the date on your device, then reload the page.';
    await expect(early.locator('.err'), 'wrong week').toHaveText(wrongWeek);

    // WHEN a visitor sends an order the form would not, THEN the server code turns it down too
    for (const [slot, by, say] of [['sat-10', 'Ben', 'Pick a time from the list.'], ['mon-10', 'A'.repeat(61), 'Enter your name, up to 60 characters.']]) {
        const answer = await page.evaluate((order) => bp.lambda('book', order), { slot, week: '2026-12-28', name: by });
        expect(answer, `answer to ${slot} for ${by}`).toEqual({ ok: false, say });
    }

    // WHEN the server code is paused or asked too often, THEN the page says so, and how long a longer wait is
    const message = 'Not available right now. Try again later.', often = 'Too much at once. Try again in a moment.';
    const within = (time) => `Too much at once. Try again in ${time}.`;
    const waits = [['60', often], ['61', within('2 minutes')], ['5400', within('90 minutes')], ['5401', within('2 hours')]];
    for (const [status, wait, reason, says] of [[503, '300', message, message], ...waits.map(([wait, says]) => [429, wait, often, says])]) {
        await app.refuse(page, SERVER_CODE, { status, headers: { 'Retry-After': wait }, json: { message: reason } });
        await button(page, 'Book').click();
        await expect(error, `reply to ${status}, wait ${wait}`).toHaveText(says);
    }
    expect(booked(app), 'stored times').toEqual([]);

    // WHEN a time is booked but the connection breaks for a while, and Book is pressed again, THEN nobody else is blamed
    const maybe = "This time is taken now, maybe by your own first press. Ask this page's author before you pick another.";
    await app.lose(page, SERVER_CODE);
    await page.route(LIST, (route) => route.abort('connectionreset'));
    await book(page, 'Monday', '10:00', 'Ada');
    await expect(error, 'lost answer').toHaveText("Couldn't reach BrewPage. Check your connection and try again.");
    await page.unroute(LIST);
    await button(page, 'Book').click();
    await expect(error, 'second press').toHaveText(maybe);

    // WHEN the page is reloaded before the answer to Book, THEN it says the same
    await app.hold(page, SERVER_CODE, { answer: true });
    await book(page, 'Monday', '13:00', 'Ada');
    await expect.poll(() => booked(app), 'stored times').toEqual(['2026-12-28_mon-10', '2026-12-28_mon-13']);
    await page.reload();
    await expect(error, 'no answer before the reload').toHaveText(maybe);

    // WHEN a time is booked but the message got lost, THEN the visitor is asked to pass the name on
    const say = "Your name did not get through. Please tell this page's author that this time is yours.";
    await page.unroute(SERVER_CODE);
    await page.route(SERVER_CODE, async (route) => {
        const response = await route.fetch();
        await route.fulfill({ response, json: { ...await response.json(), say } });
    });
    await book(page, 'Friday', '10:00', 'Ada');
    await card(page, ['Friday, 10:00']);
    await expect(page.locator('#done .err'), 'what is missing').toHaveText(say);

    // WHEN the author opens the page and the list cannot be read, THEN it does not say that nobody booked
    const author = await app.owner(PHONE);
    await app.refuse(author, LIST, { times: Infinity, json: { message } });
    await author.reload();
    await expect(author.locator('#owner-status'), 'author view').toHaveText('The bookings could not be read. Reload the page.');
});

test('without server code or without saving the page says that nothing can be booked and asks for no name', async ({ app }) => {
    const page = await app.open(PHONE);
    const nothing = async (says) => {
        await expect(page.locator('#note'), 'reason').toHaveText(says);
        await expect(invitation(page), 'invitation and form').toHaveCount(0);
        await expect(time(page, 'Monday', '10:00'), 'times').toBeDisabled();
    };

    // WHEN there is no server code, THEN the first press finds out
    await app.refuse(page, SERVER_CODE, { status: 404 });
    await book(page, 'Friday', '10:00', 'Ada');
    await nothing("Times can't be booked on this page yet: its server code is missing or turned off.");

    // WHEN saving fails once, THEN the page works; for longer, it says when to come back; on a copy that never saves, only that
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await expect(button(page, 'Book'), 'page is ready').toBeEnabled();
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await nothing('Booking is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await nothing('This copy does not take bookings.');
});
