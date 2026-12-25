import { covered, expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const field = (page, name) => page.getByRole('textbox', { name });
const signups = (app) => app.entries('signups').map((entry) => entry.value);

const PHONE = { width: 375 }, MINE = '**/_bp/state/v1/signups/me';
const ADA = { name: 'Ada', email: 'ada@example.com', session: 'afternoon' };
const BEN = { name: 'Ben', email: 'ben@example.com', session: 'afternoon' };
const EVE = { name: 'Eve', email: 'eve@example.com', session: 'afternoon' };

// Sign up stays disabled until the page can save, so "enabled" means the page is ready.
const ready = (page) => expect(button(page, 'Sign up'), 'page is ready').toBeEnabled();

// How many signed up for each session, then the total beside the question.
async function counts(page, morning, afternoon, total) {
    const tiles = [`10:00 ${morning} signed up`, `15:00 ${afternoon} signed up`];
    await expect(page.locator('.radio'), 'sessions').toHaveText(tiles, { useInnerText: true });
    await expect(page.locator('#total'), 'total').toHaveText(total);
}

async function filled(page, { name, email, session }) {
    await expect(field(page, 'Name'), 'name in the form').toHaveValue(name);
    await expect(field(page, 'Email'), 'email in the form').toHaveValue(email);
    await expect(page.locator('input:checked'), 'session in the form').toHaveValue(session);
}

async function signUp(page, { name, email }) {
    await field(page, 'Name').fill(name);
    await field(page, 'Email').fill(email);
    await page.getByLabel('15:00').check();
    await button(page, 'Sign up').click();
}

// The one line on top of the card says what is saved, or that a change is not.
const onTop = (page, text) => expect(page.locator('#own p').filter({ visible: true }), 'line on top of the card').toHaveText(text);
const signedUp = (page, name, time) => onTop(page, `You're in, ${name}: Saturday, ${time}. Change it below and press Update, or remove it.`);
const unsaved = (page) => onTop(page, 'Your change is not saved yet: press Update.');

// The page reads the totals every 5 seconds: moves its clock on to the next reading and waits for that.
const nextTotals = (page) => Promise.all([page.waitForResponse(/_stats/), page.clock.fastForward(7_000)]);

const byTouch = {
    async signUp(page) {
        for (const [name, text] of [['Name', ADA.name], ['Email', ADA.email]]) await field(page, name).fill(text);
        await page.getByText('15:00').tap();
        await button(page, 'Sign up').tap();
    },
    press: (page, x, y) => page.touchscreen.tap(x, y),
};
const byKeyboard = {
    async signUp(page) {
        for (const text of [ADA.name, ADA.email]) await page.keyboard.press('Tab').then(() => page.keyboard.type(text));
        for (const key of ['Tab', 'ArrowDown', 'Enter']) await page.keyboard.press(key);
    },
    press: (page, x, y) => page.mouse.click(x, y),
};

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: a sign-up is saved and stays after a reload`, async ({ app }) => {
        // GIVEN a workshop nobody has signed up for
        const page = await app.open({ width, theme, now: '2026-06-10T10:00:00Z' });
        await ready(page);
        await counts(page, 0, 0, 'Be the first');
        await app.shot(`${width}-${theme}-start`);
        const { x, y } = await button(page, 'Sign up').boundingBox();
        await page.clock.pauseAt('2026-06-10T10:01:00Z');

        // WHEN the visitor fills in the form, picks the second session and signs up
        await act.signUp(page);

        // THEN the page confirms it with day and time on top of the card and counts it
        await expect(page.locator('#status'), 'notice').toHaveText('Thanks! Your sign-up is saved.');
        await signedUp(page, 'Ada', '15:00');
        await expect(button(page, 'Update'), 'where the keyboard goes on').toBeFocused();
        await counts(page, 0, 1, '1 signed up');
        await expect(page.locator('#status'), 'notice has slid in').toHaveCSS('opacity', '1');
        await app.shot(`${width}-${theme}-done`);

        // WHEN the same spot is pressed again 0.6 s later, where 10:00 stands now, THEN 15:00 stays; a second later it can be changed and taken back
        await page.clock.fastForward(600);
        await act.press(page, x + 12, y + 10);
        await signedUp(page, 'Ada', '15:00');
        await page.clock.fastForward(600);
        await act.press(page, x + 12, y + 10);
        await unsaved(page);
        await page.getByLabel('15:00').press('Space');
        await signedUp(page, 'Ada', '15:00');

        // THEN it all stands after a reload too
        await page.reload();
        await signedUp(page, 'Ada', '15:00');
        await counts(page, 0, 1, '1 signed up');
        await filled(page, ADA);
        expect(signups(app), 'stored sign-ups').toEqual([ADA]);

        // WHEN 10:00 is pressed only 0.3 s after the sign-up came back, THEN Update saves it
        await page.clock.fastForward(300);
        await act.press(page, x + 12, y + 10);
        await button(page, 'Update').click();
        await signedUp(page, 'Ada', '10:00');
        expect(signups(app), 'stored sign-ups').toEqual([{ ...ADA, session: 'morning' }]);
    });
}

test('two visitors sign up, change and take back; the author removes a sign-up', async ({ app }) => {
    // GIVEN Ada, who signed up for the afternoon
    const ada = await app.visitor('ada', PHONE);
    await signUp(ada, ADA);
    await signedUp(ada, 'Ada', '15:00');

    // WHEN Ben signs up too, on a page inside a frame, and moves to the morning, THEN his one sign-up moves, and he never sees who else is in
    const ben = (await app.visitor('ben', { ...PHONE, framed: true })).frameLocator('iframe');
    await ready(ben);
    await counts(ben, 0, 1, '1 signed up');
    await app.shot('375-light-framed');
    await signUp(ben, BEN);
    await counts(ben, 0, 2, '2 signed up');
    await ben.getByLabel('10:00').press('Space');
    await button(ben, 'Update').click();
    await signedUp(ben, 'Ben', '10:00');
    await counts(ben, 1, 1, '2 signed up');
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN the author opens the page and signs up too, THEN every sign-up is listed with its address, the last changed first
    const author = await app.owner({ ...PHONE, now: Date.now() }), rows = author.locator('#owner-list li');
    const saved = String.raw`·\ssaved\s\w{3}\s\d+, [\d:]+\s[AP]MRemove$`;
    await expect(rows, 'all sign-ups').toHaveText([
        new RegExp(`^Ben ben@example\\.comSaturday, 10:00 ${saved}`), new RegExp(`^Ada ada@example\\.comSaturday, 15:00 ${saved}`)]);
    await app.shot('375-light-author');
    await signUp(author, EVE);
    await expect(rows, 'all sign-ups').toHaveText([/^Eve /, /^Ben /, /^Ada /]);

    // WHEN the author removes Ben's, after a slip and a lost connection, THEN exactly this sign-up goes
    await app.nearlyRemoveRow(author, rows.nth(1));
    await app.removeRow(author, rows.nth(1));
    await expect(author.locator('#status', { hasText: /^Removed\.$/ }), 'notice').toBeInViewport({ ratio: 1 });
    await expect(button(author, 'Remove Ada'), 'the next Remove').toBeFocused();
    await counts(author, 0, 2, '2 signed up');
    expect(signups(app), 'stored sign-ups').toEqual([ADA, EVE]);

    // WHEN Ada changes only her name, THEN the author's list follows by itself and her row keeps the focus
    await field(ada, 'Name').fill('Ada Lovelace');
    await button(ada, 'Update').click();
    await signedUp(ada, 'Ada Lovelace', '15:00');
    await nextTotals(author);
    await expect(rows, 'all sign-ups').toHaveText([/^Ada Lovelace ada@example\.com/, /^Eve /]);
    await expect(button(author, 'Remove Ada Lovelace'), 'Remove of the same sign-up').toBeFocused();
});

test('what is typed or picked is never lost; two tabs follow each other', async ({ app }) => {
    // GIVEN Ada filled in the form and reloads before she signs up, THEN all of it is still there
    const page = await app.open({ ...PHONE, now: '2026-06-10T10:00:00Z' }), name = field(page, 'Name'), notice = page.locator('#status');
    await name.fill(ADA.name);
    await field(page, 'Email').fill(ADA.email);
    await page.getByLabel('15:00').check();
    await page.reload();
    await filled(page, ADA);

    // WHEN she types on while it is being saved, THEN the page says that it is saved and that the longer name is not
    const saved = await app.hold(page, MINE, { method: 'PUT', answer: true });
    await button(page, 'Sign up').click();
    await name.fill('Ada Lovelace');
    saved();
    await expect(notice, 'notice').toHaveText('Thanks! Your sign-up is saved.');
    await unsaved(page);
    await expect(page.locator('input:focus'), 'name after the save').toHaveValue('Ada Lovelace');

    // WHEN she reloads and types before the sign-up arrives, THEN the page says that it loads, the new name stays and Update keeps the rest
    const read = await app.hold(page, MINE, { method: 'GET' });
    await page.reload();
    await name.fill('Ada L.');
    await page.clock.fastForward(1_000);
    await expect(notice, 'notice').toHaveText('Loading...');
    read();
    await unsaved(page);
    await button(page, 'Update').click();
    await signedUp(page, 'Ada L.', '15:00');

    // WHEN the saved sign-up cannot be read after a reload, THEN one press on Sign up still keeps what she leaves alone
    await app.refuse(page, MINE, { method: 'GET', times: Infinity, json: { message: 'The list is busy.' } });
    await page.reload();
    await expect(page.locator('.err'), 'error').toHaveText('The list is busy.');
    await page.unroute(MINE);
    await name.fill('Ada K.');
    await button(page, 'Sign up').click();
    await signedUp(page, 'Ada K.', '15:00');
    expect(signups(app), 'stored sign-ups').toEqual([{ ...ADA, name: 'Ada K.' }]);

    // WHEN her other session is refused here and she changes the name in another tab, THEN it comes here beside that session, and Update saves both
    const other = await app.tab(page);
    await signedUp(other, 'Ada K.', '15:00');
    await page.getByLabel('10:00').press('Space');
    await app.refuse(page, MINE, { method: 'PUT', json: { message: 'The list is busy.' } });
    await button(page, 'Update').click();
    await expect(page.locator('.err'), 'error').toHaveText('The list is busy.');
    await field(other, 'Name').fill('Ada King');
    await button(other, 'Update').click();
    await expect(name, 'name from the other tab').toHaveValue('Ada King');
    await unsaved(page);
    await button(page, 'Update').click();
    for (const tab of [page, other]) await signedUp(tab, 'Ada King', '10:00');
    expect(signups(app), 'stored sign-ups').toEqual([{ ...ADA, name: 'Ada King', session: 'morning' }]);

    // WHEN she takes it back here and Enter lands on Sign up right after, THEN it stays removed, in the other tab too
    await page.clock.pauseAt('2026-06-10T10:10:00Z');
    await button(page, 'Remove my sign-up').press('Enter');
    await expect(button(page, 'Sign up'), 'where the keyboard goes on').toBeFocused();
    await page.keyboard.press('Enter');
    await expect(notice, 'notice').toHaveText('Your sign-up is removed.');
    for (const tab of [page, other]) await ready(tab);
    expect(signups(app), 'stored sign-ups').toEqual([]);
});

test('a missing session, a wrong name or email is told at the field; a copy that cannot save says so', async ({ app }) => {
    const page = await app.open(PHONE), note = page.locator('#note');
    await expect(field(page, 'Email'), 'read out with the empty field').toHaveAccessibleDescription('');
    await field(page, 'Name').fill(ADA.name);
    await field(page, 'Email').fill(ADA.email);
    await button(page, 'Sign up').click();
    await expect(page.locator('#sessions + .err'), 'error under the sessions').toHaveText('Pick a session first.');
    await expect(page.getByLabel('10:00'), 'where to go on').toBeFocused();

    await signUp(page, { ...ADA, name: '   ' });
    await expect(page.locator('#name + .err'), 'error under the name').toHaveText('Add your name first.');
    await expect(field(page, 'Name'), 'where to go on').toBeFocused();
    await app.shot('375-light-error');
    await page.keyboard.type('Ada');
    await expect(page.locator('.err'), 'error after typing').toBeHidden();
    await signUp(page, { ...ADA, email: 'ada@example' });
    await expect(page.locator('#email + .err'), 'error under the email').toHaveText('Add the end of your email, like .com.');
    expect(signups(app), 'stored sign-ups').toEqual([]);
    const unusual = { ...ADA, email: "o'neil+web@mail.xn--p1ai.museum" };
    await signUp(page, unusual);
    await signedUp(page, 'Ada', '15:00');
    expect(signups(app), 'stored sign-ups').toEqual([unusual]);

    // WHEN saving fails once, THEN another session can still be saved, also with an address stored hidden, which typing replaces as a whole
    await page.route('**/_bp/state/v1', async (route) => route.fulfill({ json: { ...await (await route.fetch()).json(), demo: true } }));
    for (const time of ['10:00', '15:00']) {
        await app.refuse(page, '**/_bp/state/v1');
        await page.reload();
        await expect(button(page, 'Update'), 'page is ready').toBeEnabled();
        await page.getByLabel(time).press('Space');
        await button(page, 'Update').click();
        await signedUp(page, 'Ada', time);
    }
    expect(signups(app), 'stored sign-ups').toEqual([{ ...ADA, email: 'o•••@m•••.museum' }]);
    await field(page, 'Email').press('x');
    await expect(field(page, 'Email'), 'new address').toHaveValue('x');

    // WHEN it fails for longer, THEN the page says when to come back; a copy that never saves says only that
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await expect(note, 'short failure').toHaveText('Signing up is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await expect(note, 'no saving at all').toHaveText('This copy does not collect sign-ups.');
    await expect(page.locator('.lead'), 'intro').toHaveText('Two sessions on Saturday.', { useInnerText: true });
    await expect(page.locator('#signup'), 'form').toBeHidden();
});

for (const width of [960, 1280]) {
    test(`${width} px: the notice of a refused form covers no question`, async ({ app }) => {
        const page = await app.open({ width, reducedMotion: true });
        await ready(page);
        await signUp(page, { ...ADA, name: '   ' });
        await expect(page.locator('#status.show'), 'notice').toHaveText('Add your name first.');
        expect(await covered(page, 'legend, label'), 'covered questions').toEqual([]);
    });
}
