import { mock } from 'node:test';
import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const time = (page, day, hour) => page.getByRole('group', { name: day }).getByRole('radio', { name: hour });
const booked = (app) => app.entries('slots').map(({ key, value }) => ({ key, value }));
// Book stays disabled until taken times can be read, so "enabled" means the page is ready.
const ready = (page) => expect(button(page, 'Book'), 'page is ready').toBeEnabled();

const TIMES = ['Monday', 'Wednesday', 'Friday'].flatMap((day) => ['10:00', '13:00', '16:00'].map((hour) => [day, hour]));
// A Thursday: the next week starts on December 28.
const PHONE = { width: 375, theme: 'light', now: new Date('2026-12-24T10:00:00Z') };
const SERVER_CODE = '**/_bp/lambda/v1/book', LIST = /_bp\/state\/v1\/slots\?/;

// The server code runs in this process when its zone is UTC, and reads the same day as the page.
const { TZ } = process.env;
test.beforeEach(() => { process.env.TZ = 'UTC'; mock.timers.enable({ apis: ['Date'], now: PHONE.now }); });
test.afterEach(() => { mock.timers.reset(); if (TZ) process.env.TZ = TZ; else delete process.env.TZ; });

// All nine times as the visitor reads them; `gone` names the others: { 'Friday 10:00': 'Taken' }.
async function times(page, free, gone = {}) {
    await expect(page.locator('#count'), 'free times').toHaveText(free);
    const labels = TIMES.map(([day, hour]) => [hour, gone[`${day} ${hour}`]].filter(Boolean).join(' '));
    await expect(page.locator('.days label'), 'times').toHaveText(labels, { useInnerText: true });
}

async function book(page, day, hour, name) {
    await ready(page);
    await time(page, day, hour).check();
    await page.getByLabel('Your name').fill(name);
    await button(page, 'Book').click();
}

// The card in place of the form: every time booked in this browser, each with its day.
const DATES = { Monday: 'December 28', Wednesday: 'December 30', Friday: 'January 1' };
async function card(page, times, dates = DATES) {
    await expect(page.getByRole('heading', { name: 'Booked for you' }), 'confirmation').toBeVisible();
    await expect(page.locator('#done-time > *'), 'own times').toHaveText(times.map((when) => `${when}${dates[when.split(',')[0]]}, UTC`));
    await expect(page.locator('#ask, #book').filter({ visible: true }), 'invitation and form').toHaveCount(0);
}

// Remove asks first: the second press counts half a second later.
const REMOVE = 'Remove Monday, 10:00 on December 28';
async function remove(page) {
    // Rows that have just moved take no press for half a second either.
    await page.clock.fastForward(500);
    await button(page, REMOVE).click();
    await page.clock.fastForward(500);
    await button(page, `Sure? ${REMOVE}`).click();
}

// The list as an older copy filled it: times were booked without their week.
const older = (page) => page.route(LIST, (route) => route.fetch().then(async (response) => route.fulfill({ response, body: (await response.text()).replaceAll('2026-12-28_', '') })));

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
        await ready(page);
        await times(page, '9 of 9 free');
        await app.shot(`${width}-${theme}-start`);
        // WHEN the visitor picks Wednesday, 13:00 and leaves a name
        await act(page);
        // THEN the page confirms it and the author's message has the name, which the list of times does not hold
        await card(page, ['Wednesday, 13:00']);
        await expect(page.getByRole('heading', { name: 'Booked for you' }), 'confirmation').toBeFocused();
        await app.shot(`${width}-${theme}-done`);
        const message = { title: 'New booking', text: 'Ada Lovelace, Wednesday, 13:00, December 30', link: new URL('/', page.url()).href, channels: ['telegram', 'email'] };
        expect(app.notices(), 'messages to the author').toEqual([message]);
        expect(booked(app), 'stored times').toEqual([{ key: '2026-12-28_wed-13', value: { taken: true } }]);
        // WHEN they come back later to a page that was an older copy, THEN it still tells them which time is theirs, also among the free ones
        await page.evaluate(() => localStorage.setItem('booking:mine', localStorage.getItem('booking:mine').replace('2026-12-28_', '')));
        await older(page);
        await page.reload();
        await card(page, ['Wednesday, 13:00']);
        await button(page, 'Book another time').click();
        await times(page, '8 of 9 free', { 'Wednesday 13:00': 'Yours' });
    });
}

test('two visitors want one time: the first gets it; the author frees it, whoever had it reads so', async ({ app }) => {
    // GIVEN Ben presses Book on Monday, 10:00, and his request is still on its way
    const ben = await app.visitor('ben', PHONE), road = Promise.withResolvers();
    await ben.route(SERVER_CODE, (route) => road.promise.then(() => route.fallback()));
    await book(ben, 'Monday', '10:00', 'Ben');
    // WHEN Ada, who has the page open in two tabs, books the same time meanwhile, THEN she has it and Ben is led to another one
    const ada = await app.visitor('ada', PHONE), second = await ada.context().newPage();
    await second.goto(ada.url());
    await book(ada, 'Monday', '10:00', 'Ada');
    await card(ada, ['Monday, 10:00']);
    road.resolve();
    await expect(ben.locator('.err'), 'error under the times').toHaveText('Just taken. Pick another time.');
    await times(ben, '8 of 9 free', { 'Monday 10:00': 'Taken' });
    await expect(time(ben, 'Monday', '13:00'), 'first free time').toBeFocused();
    // WHEN he picks another one, THEN he gets that one, and the author two messages
    await book(ben, 'Friday', '16:00', '\u039d\u03af\u03ba\u03bf\u03c2');
    await card(ben, ['Friday, 16:00']);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    expect(app.notices().map(({ text }) => text), 'messages to the author').toEqual(['Ada, Monday, 10:00, December 28', '\u039d\u03af\u03ba\u03bf\u03c2, Friday, 16:00, January 1']);
    // WHEN the author opens the page, THEN both times are listed, the newest booking first
    const author = await app.owner(PHONE);
    const rows = author.locator('#owner-list li'), row = (when) => `${when}${DATES[when.split(',')[0]].replace(/(?<=^...)[a-z]+/, '')}, booked Dec 24Remove`;
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(rows, 'booked times').toHaveText([row('Friday, 16:00'), row('Monday, 10:00')]);
    await app.shot('375-light-author');
    // WHEN Ada books in her other tab, THEN both times are hers, and the author's list follows; the focus stays on Monday
    const monday = button(author, REMOVE);
    await monday.focus();
    await older(author);
    await book(second, 'Wednesday', '10:00', 'Ada');
    await card(second, ['Monday, 10:00', 'Wednesday, 10:00']);
    await author.clock.fastForward('00:30');
    await expect(rows, 'booked times').toHaveText([row('Wednesday, 10:00'), row('Friday, 16:00'), row('Monday, 10:00')]);
    await expect(monday, 'Remove of the same time').toBeFocused();
    // WHEN the author presses Remove twice, quickly, THEN it only asks, and the question goes away again
    await author.clock.fastForward(500);
    await monday.dblclick();
    await expect(button(author, `Sure? ${REMOVE}`), 'question').toHaveText('Sure?');
    await author.clock.fastForward(4_000);
    await expect(monday, 'button after 4 seconds').toHaveText('Remove');
    expect(booked(app).length, 'stored times').toBe(3);
    // Without a connection the reason stands in the row; with one only that time is free again.
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.context().setOffline(true);
    await remove(author);
    await expect(rows.last().getByText("Couldn't reach BrewPage. Check your connection and try again."), 'reason in the row').toBeInViewport({ ratio: 1 });
    await author.context().setOffline(false);
    await remove(author);
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed. The time is free again.');
    await times(author, '7 of 9 free', { 'Wednesday 10:00': 'Taken', 'Friday 16:00': 'Taken' });
    await expect(button(author, 'Remove Friday, 16:00 on January 1'), 'next row').toBeFocused();
    await ada.reload();
    await card(ada, ['Wednesday, 10:00']);
    const lost = 'No longer booked for you: Monday, 10:00 on December 28.';
    await expect(ada.locator('#done .err'), 'what happened to her time').toHaveText(lost);
    // WHEN Ben gets that time but his answer is slow, and meanwhile the author frees it and Ada books it, THEN he does not take her booking for his
    const answer = Promise.withResolvers();
    await ben.route(SERVER_CODE, async (route) => { const response = await route.fetch(); await answer.promise; await route.fulfill({ response }); }, { times: 1 });
    await button(ben, 'Book another time').click();
    await book(ben, 'Monday', '10:00', 'Ben');
    await expect.poll(() => booked(app).map(({ key }) => key), 'stored times').toEqual(['fri-16', 'wed-10', 'mon-10'].map((id) => `2026-12-28_${id}`));
    await author.clock.fastForward('00:30');
    await expect(rows, 'booked times').toHaveCount(3);
    await remove(author);
    await expect(rows, 'booked times').toHaveCount(2);
    await button(ada, 'Book another time').click();
    await ada.clock.fastForward('00:30');
    await book(ada, 'Monday', '10:00', 'Ada');
    await card(ada, ['Monday, 10:00', 'Wednesday, 10:00']);
    answer.resolve();
    await expect(ben.locator('#done .err'), 'what happened to his time').toHaveText(lost);
    await card(ben, ['Friday, 16:00']);
    // WHEN Ada picks one more time, reloads instead of booking it, and Ben takes it, THEN her card stays without a word about it
    await button(ada, 'Book another time').click();
    await time(ada, 'Friday', '13:00').check();
    await ada.reload();
    await card(ada, ['Monday, 10:00', 'Wednesday, 10:00']);
    await button(ben, 'Book another time').click();
    await book(ben, 'Friday', '13:00', 'Ben');
    await ada.clock.fastForward('00:30');
    await expect(ada.locator('#count'), 'free times').toHaveText('5 of 9 free');
    await expect(ada.locator('#status'), 'notice').toHaveText('');
});

test('when every time is taken the page says so and asks for nothing', async ({ app }) => {
    const ada = await app.visitor('ada', PHONE);
    for (const [i, when] of TIMES.entries()) {
        if (i) await button(ada, 'Book another time').click();
        await book(ada, ...when, 'Ada');
    }
    await expect(button(ada, 'Book another time'), 'way to a tenth time').toBeHidden();
    const ben = await app.visitor('ben', PHONE);
    await times(ben, 'All times are taken', Object.fromEntries(TIMES.map((when) => [when.join(' '), 'Taken'])));
    await expect(ben.locator('#ask, #who').filter({ visible: true }), 'invitation and form').toHaveCount(0);
});

test('inside a frame, left open into a new week: the page shows that week, with its own free times, before it books', async ({ app }) => {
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
    await booking.getByLabel('Your name').fill('Ada');
    mock.timers.setTime(+now + 120_000);
    await page.clock.fastForward('02:00');
    await booking.locator('body').dispatchEvent('visibilitychange');
    await times(booking, '9 of 9 free');
    await expect(booking.locator('.err'), 'notice').toHaveText('A new week has begun. Check the date, then press Book.');
    await expect(booking.locator('#week'), 'week of the times').toHaveText('Next week, from Monday, January 4. Times are in UTC.');
    await button(booking, 'Book').click();
    await card(booking, ['Monday, 10:00', 'Friday, 10:00'], { Monday: 'December 28', Friday: 'January 8' });
    expect(booked(app).map(({ key }) => key), 'stored times').toEqual(['2026-12-28_mon-10', '2027-01-04_fri-10']);
    // WHEN a meeting is over, THEN it leaves the card
    await page.clock.fastForward(5 * 864e5);
    await page.reload();
    await card(booking, ['Friday, 10:00'], { Friday: 'January 8' });
});

test('says why a time is not booked, and when the author did not get the name', async ({ app }) => {
    // WHEN no time is picked or no name fits, THEN the page asks for it and books nothing
    const page = await app.open(PHONE), error = page.locator('.err');
    await button(page, 'Book').click();
    await expect(error, 'no time picked').toHaveText('Pick a free time first.');
    await app.shot('375-light-error');
    await time(page, 'Friday', '10:00').check();
    for (const name of ['   ', 'a'.repeat(61)]) {
        await book(page, 'Friday', '10:00', name);
        await expect(error, `a name of ${name.length} characters`).toHaveText('Enter your name, up to 60 characters.');
        await expect(page.getByLabel('Your name'), 'name field').toBeFocused();
    }
    // WHEN the page is opened again before Book, THEN the time and the name are still there
    await page.getByLabel('Your name').fill('Ada');
    await page.reload();
    await expect(time(page, 'Friday', '10:00'), 'picked time').toBeChecked();
    await expect(page.getByLabel('Your name'), 'name').toHaveValue('Ada');
    // WHEN the clock of a device is a week ahead, THEN the server code gives no time of that week
    const early = await app.visitor('ben', { ...PHONE, now: new Date('2026-12-31T10:00:00Z') });
    await book(early, 'Friday', '10:00', 'Ben');
    await expect(early.locator('.err'), 'wrong week').toHaveText('These times are not for next week. Check the date on your device, then reload the page.');
    // WHEN the server code is paused, THEN the page says so and Book is there for another try
    const message = 'Not available right now. Try again later.', say = "Your name did not get through. Please tell this page's author that this time is yours.";
    await page.route(SERVER_CODE, (route) => route.fulfill({ status: 503, json: { status: 503, message } }), { times: 1 });
    app.expectError(/status of 503/);
    await button(page, 'Book').click();
    await expect(error, 'server code is paused').toHaveText(message);
    // WHEN a time is booked but its answer gets lost, with it the list, and Book is pressed again, THEN nobody else is blamed
    const maybe = "This time is taken now, maybe by your own first press. Ask this page's author before you pick another.";
    await page.route(SERVER_CODE, (route) => route.fetch().then(() => route.abort()), { times: 1 });
    app.expectError(/ERR_FAILED/);
    await page.route(LIST, (route) => route.abort());
    await book(page, 'Monday', '10:00', 'Ada');
    await expect(error, 'lost answer').toHaveText("Couldn't reach BrewPage. Check your connection and try again.");
    await page.unroute(LIST);
    await button(page, 'Book').click();
    await expect(error, 'second press').toHaveText(maybe);
    // The same when the server code runs out of time, or the name is corrected and the page reloaded before the answer.
    app.expectError(/status of 504/);
    await page.route(SERVER_CODE, (route) => route.fetch().then(() => route.fulfill({ status: 504, json: { code: 'LAMBDA_TIMEOUT', message: 'Took too long.' } })), { times: 1 });
    await book(page, 'Monday', '16:00', 'Ada');
    await expect(error, 'out of time').toHaveText(maybe);
    await page.route(SERVER_CODE, (route) => route.fetch().then(() => {}), { times: 1 });
    await book(page, 'Monday', '13:00', 'Ada');
    await page.getByLabel('Your name').fill('Ada L');
    await expect.poll(() => booked(app).length, 'stored times').toBe(3);
    await page.reload();
    await expect(error, 'no answer before the reload').toHaveText(maybe);
    // WHEN a time is booked but the message got lost, THEN the visitor is asked to pass the name on
    await page.route(SERVER_CODE, async (route) => { const response = await route.fetch(); await route.fulfill({ response, json: { ...(await response.json()), say } }); });
    await book(page, 'Friday', '10:00', 'Ada');
    await card(page, ['Friday, 10:00']);
    await expect(page.locator('#done .err'), 'what is missing').toHaveText(say);
    // WHEN the author opens the page and the list cannot be read, THEN it does not say that nobody booked
    const author = await app.owner(PHONE);
    await author.route(LIST, (route) => route.fulfill({ status: 503, json: { status: 503, message } }));
    await author.reload();
    await expect(author.locator('#owner-status'), 'author view').toHaveText('The bookings could not be read. Reload the page.');
});

test('without server code or without saving the page says that nothing can be booked and asks for no name', async ({ app }) => {
    const page = await app.open(PHONE);
    const nothing = async (says) => {
        await expect(page.locator('#note'), 'reason').toHaveText(says);
        await expect(page.locator('#ask, #who').filter({ visible: true }), 'invitation and form').toHaveCount(0);
        await expect(time(page, 'Monday', '10:00'), 'times').toBeDisabled();
    };
    // WHEN there is no server code, THEN the first press finds out
    await page.route(SERVER_CODE, (route) => route.fulfill({ status: 404, json: { status: 404, message: 'Not found.' } }));
    app.expectError(/book\)$/);
    await book(page, 'Friday', '10:00', 'Ada');
    await nothing("Times can't be booked on this page yet: its server code is missing or turned off.");
    // WHEN saving fails once, THEN the page works; twice, it says when to come back; on a copy that never saves, only that
    const fails = (times) => page.route('**/_bp/state/v1', (route) => (times-- > 0 ? route.fulfill({ status: 503 }) : route.fallback())).then(() => page.reload());
    app.expectError(/status of 503/);
    await fails(1);
    await ready(page);
    await fails(2);
    await nothing('Booking is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await nothing('This copy does not take bookings.');
});
