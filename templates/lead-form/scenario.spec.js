import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const field = (page, name) => page.getByRole('textbox', { name });
const signups = (app) => app.entries('signups').map((entry) => entry.value);

const ADA = { name: 'Ada', email: 'ada@example.com', session: 'afternoon' };
const BEN = { name: 'Ben', email: 'ben@example.com', session: 'afternoon' };
const EVE = { name: 'Eve', email: 'eve@example.com', session: 'afternoon' };
const OFFLINE = "Couldn't reach BrewPage. Check your connection and try again.";

// Sign up stays disabled until the page can save, so "enabled" means the page is ready.
const ready = (page) => expect(button(page, 'Sign up'), 'page is ready').toBeEnabled();

// How many signed up for each session, then the total beside the question.
async function counts(page, morning, afternoon, total) {
    const tiles = [`10:00 ${morning} signed up`, `15:00 ${afternoon} signed up`];
    await expect(page.locator('.radio'), 'sessions').toHaveText(tiles, { useInnerText: true });
    await expect(page.locator('#total'), 'total').toHaveText(total);
}

// What stands in the form: name, email, session.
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

// Remove asks first: the second press counts half a second later.
async function removeRow(page, row) {
    await row.getByRole('button').click();
    await page.clock.fastForward(500);
    await row.getByRole('button').click();
}

async function signedUp(page, name, time) {
    await expect(page.locator('#done').filter({ visible: true }), 'confirmation').toHaveText(`You're in, ${name}: Saturday, ${time}. Change it above and press Update, or remove it.`);
    await expect(button(page, 'Update'), 'can be changed').toBeEnabled();
}

// The card looks saved only while it holds what is saved; else the line under the button says so.
async function unsaved(page) {
    await expect(page.locator('#done, #hint, #unsaved').filter({ visible: true }), 'line under the button').toHaveText('Your change is not saved yet: press Update.');
    await expect(page.locator('form.in'), 'saved look of the card').toHaveCount(0);
}

// The server's answers to `method` for the own entry wait until the returned function is called.
async function late(page, method) {
    const released = Promise.withResolvers();
    await page.route('**/_bp/state/v1/signups/me', async (route) => {
        if (route.request().method() !== method) return route.fallback();
        const response = await route.fetch();
        await released.promise;
        return route.fulfill({ response });
    });
    return released.resolve;
}

const byTouch = async (page) => {
    await field(page, 'Name').fill(ADA.name);
    await field(page, 'Email').fill(ADA.email);
    await page.getByText('15:00').tap();
    await button(page, 'Sign up').tap();
};
const byKeyboard = async (page) => {
    await page.keyboard.press('Tab');
    await page.keyboard.type(ADA.name);
    await page.keyboard.press('Tab');
    await page.keyboard.type(ADA.email);
    for (const key of ['Tab', 'ArrowDown', 'Enter']) await page.keyboard.press(key);
};

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: a sign-up is saved and stays after a reload`, async ({ app }) => {
        // GIVEN a workshop nobody has signed up for
        const page = await app.open({ width, theme });
        await ready(page);
        await counts(page, 0, 0, 'Be the first');
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor fills in the form, picks the second session and signs up
        const place = await page.locator('#send').evaluate((el) => el.offsetTop);
        await act(page);

        // THEN the page confirms it with day and time and counts it, the button stays in its place
        await expect(page.locator('#status'), 'notice').toHaveText('Thanks! Your sign-up is saved.');
        await expect(page.locator('#status'), 'notice has slid in').toHaveCSS('opacity', '1');
        await signedUp(page, 'Ada', '15:00');
        await expect(button(page, 'Update'), 'where the keyboard goes on').toBeFocused();
        await counts(page, 0, 1, '1 signed up');
        await app.shot(`${width}-${theme}-done`);
        await expect(page.locator('#send'), 'place of the button').toHaveJSProperty('offsetTop', place);

        // THEN it all stands after a reload too
        await page.reload();
        await signedUp(page, 'Ada', '15:00');
        await counts(page, 0, 1, '1 signed up');
        await filled(page, ADA);
        expect(signups(app), 'stored sign-ups').toEqual([ADA]);
    });
}

test('two visitors sign up, change and take back; the author removes a sign-up', async ({ app }) => {
    // GIVEN Ada signed up for the afternoon
    const phone = { width: 375, theme: 'light' };
    const ada = await app.visitor('ada', phone);
    await signUp(ada, ADA);
    await signedUp(ada, 'Ada', '15:00');

    // WHEN Ben signs up too, on a page inside a frame, and then moves to the morning, THEN his one sign-up moves, and he never sees who else is in
    const ben = (await app.visitor('ben', { ...phone, framed: true })).frameLocator('iframe');
    await ready(ben);
    await counts(ben, 0, 1, '1 signed up');
    await app.shot('375-light-framed');
    await signUp(ben, BEN);
    await signedUp(ben, 'Ben', '15:00');
    await counts(ben, 0, 2, '2 signed up');
    await ben.getByLabel('10:00').check();
    await button(ben, 'Update').click();
    await signedUp(ben, 'Ben', '10:00');
    await counts(ben, 1, 1, '2 signed up');
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN the author opens the page, THEN every sign-up is listed with its address, the last changed first
    const author = await app.owner({ ...phone, now: Date.now() });
    const rows = author.locator('#owner-list li'), remove = rows.nth(1).getByRole('button');
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(rows, 'all sign-ups').toHaveText([/^Ben ben@example\.comSaturday, 10:00 · .+Remove$/, /^Ada ada@example\.comSaturday, 15:00 · .+Remove$/]);
    await app.shot('375-light-author');
    await signUp(author, EVE);
    await expect(rows, 'all sign-ups').toHaveText([/^Eve /, /^Ben /, /^Ada /]);

    // WHEN Remove is pressed twice, quickly, THEN it only asks, and the question goes away again
    await author.clock.fastForward(500);
    await remove.dblclick();
    await expect(remove, 'question').toHaveText('Sure?');
    await expect(remove, 'question').toHaveAccessibleName('Sure? Remove Ben');
    await author.clock.fastForward(4_000);
    await expect(button(author, 'Remove Ben'), 'after the question').toHaveText('Remove');
    expect(signups(app), 'stored sign-ups').toEqual([ADA, { ...BEN, session: 'morning' }, EVE]);

    // WHEN Remove cannot reach the server, THEN the reason stands in its row
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.context().setOffline(true);
    await removeRow(author, rows.nth(1));
    await expect(rows.nth(1).getByText(OFFLINE), 'reason in the row').toBeInViewport({ ratio: 1 });
    await expect(remove, 'after a failed Remove').toHaveText('Remove');
    await author.context().setOffline(false);

    // WHEN it is pressed again half a second after the question, THEN exactly this sign-up goes
    await removeRow(author, rows.nth(1));
    await expect(author.getByText('Removed.'), 'answer to Remove').toBeInViewport({ ratio: 1 });
    await expect(button(author, 'Remove Ada'), 'the next Remove').toBeFocused();
    await counts(author, 0, 2, '2 signed up');
    expect(signups(app), 'stored sign-ups').toEqual([ADA, EVE]);

    // WHEN Ada changes only her name, THEN the author's list follows by itself, the last changed first, and her row keeps the focus
    await field(ada, 'Name').fill('Ada Lovelace');
    await button(ada, 'Update').click();
    await signedUp(ada, 'Ada Lovelace', '15:00');
    await expect(rows, 'all sign-ups').toHaveText([/^Ada Lovelace ada@example\.com/, /^Eve /], { timeout: 10_000 });
    await expect(button(author, 'Remove Ada Lovelace'), 'Remove of the same sign-up').toBeFocused();

    // WHEN Ada takes her own sign-up back, THEN only the author is signed up and she can start again
    await button(ada, 'Remove my sign-up').click();
    await expect(ada.locator('#status'), 'notice').toHaveText('Your sign-up is removed.');
    await expect(button(ada, 'Sign up'), 'where the keyboard goes on').toBeFocused();
    await counts(ada, 0, 1, '1 signed up');
});

test('what is typed or picked is never lost; two tabs follow each other', async ({ app }) => {
    // GIVEN Ada filled in the form and reloads before she signs up, THEN all of it is still there
    const page = await app.open({ width: 375 });
    const name = field(page, 'Name'), saved = await late(page, 'PUT');
    await name.fill(ADA.name);
    await field(page, 'Email').fill(ADA.email);
    await page.getByLabel('15:00').check();
    await page.reload();
    await filled(page, ADA);

    // WHEN she types on while it is being saved, THEN the page says that it is saved and keeps the longer name and the focus
    await button(page, 'Sign up').click();
    await name.fill('Ada Lovelace');
    saved();
    await expect(page.locator('#status'), 'notice').toHaveText('Thanks! Your sign-up is saved.');
    await unsaved(page);
    await expect(page.locator('input:focus'), 'name after the save').toHaveValue('Ada Lovelace');

    // WHEN she takes the longer name back, THEN the card looks saved again; WHEN she picks the other session, THEN not
    await name.fill(ADA.name);
    await signedUp(page, 'Ada', '15:00');
    await page.getByLabel('10:00').check();
    await unsaved(page);

    // WHEN she reloads and types before the saved sign-up arrives, THEN the session and the text stay and Update keeps the saved email
    const read = await late(page, 'GET');
    await page.reload();
    await name.fill('Ada L.');
    read();
    await unsaved(page);
    await button(page, 'Update').click();
    await signedUp(page, 'Ada L.', '10:00');

    // WHEN the saved sign-up cannot be read after a reload, THEN one press on Sign up still keeps what she leaves alone
    app.expectError(/ERR_FAILED/);
    await page.route('**/_bp/state/v1/signups/me', (route) => route.abort());
    await page.reload();
    await expect(page.locator('.err'), 'error').toHaveText(OFFLINE);
    await page.unrouteAll();
    const again = await late(page, 'GET');
    await name.fill('Ada L.');
    await button(page, 'Sign up').click();
    await expect(page.locator('#status'), 'notice').toHaveText('Saving...');
    await expect(button(page, 'Sign up'), 'a second press').toBeDisabled();
    again();
    await signedUp(page, 'Ada L.', '10:00');
    expect(signups(app), 'stored sign-ups').toEqual([{ ...ADA, name: 'Ada L.', session: 'morning' }]);

    // GIVEN another session that could not be saved here, and a name that she changed and took back
    const otherTab = await page.context().newPage();
    await otherTab.goto(page.url());
    await signedUp(otherTab, 'Ada L.', '10:00');
    await page.getByLabel('15:00').check();
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await page.context().setOffline(true);
    await button(page, 'Update').click();
    await expect(page.locator('.err'), 'error').toHaveText(OFFLINE);
    await page.context().setOffline(false);
    for (const typed of ['Ada', 'Ada L.']) await name.fill(typed);

    // WHEN she changes the name in another tab, THEN it comes here beside the picked session before it is read again, and Update saves both
    await late(page, 'GET');
    await field(otherTab, 'Name').fill('Ada King');
    await button(otherTab, 'Update').click();
    await expect(name, 'name from the other tab').toHaveValue('Ada King');
    await unsaved(page);
    await button(page, 'Update').click();
    await signedUp(page, 'Ada King', '15:00');
    expect(signups(app), 'stored sign-ups').toEqual([{ ...ADA, name: 'Ada King' }]);

    // WHEN the answer to a save in the other tab comes only after a newer save here, THEN that tab shows the newer one
    const answered = await late(otherTab, 'PUT');
    await field(otherTab, 'Name').fill('Ada Old');
    await button(otherTab, 'Update').click();
    await expect.poll(() => signups(app)[0].name, 'saved first').toBe('Ada Old');
    await name.fill('Ada New');
    await button(page, 'Update').click();
    await signedUp(page, 'Ada New', '15:00');
    answered();
    await signedUp(otherTab, 'Ada New', '15:00');

    // WHEN she removes it here and presses a second time as soon as Sign up has the focus, THEN it stays removed, in the other tab too
    await page.locator('#send').evaluate((send) => send.addEventListener('focus', () => send.click(), { once: true }));
    await button(page, 'Remove my sign-up').press('Enter');
    await ready(otherTab);
    await expect(page.locator('#status'), 'notice').toHaveText('Your sign-up is removed.');
    expect(signups(app), 'stored sign-ups').toEqual([]);
});

test('a missing session, a wrong name or email is told at the field; a copy that cannot save says so', async ({ app }) => {
    const page = await app.open({ width: 375 });
    await field(page, 'Name').fill(ADA.name);
    await field(page, 'Email').fill(ADA.email);
    await button(page, 'Sign up').click();
    await expect(page.locator('#sessions + .err'), 'error under the sessions').toHaveText('Pick a session first.');
    await expect(page.getByLabel('10:00'), 'where to go on').toBeFocused();
    await expect(page.locator('input:checked'), 'marked session').toHaveCount(0);

    await signUp(page, { ...ADA, name: '   ' });
    await expect(page.locator('#name + .err'), 'error under the name').toHaveText('Add your name first.');
    await expect(field(page, 'Name'), 'where to go on').toBeFocused();
    await app.shot('375-light-error');
    await page.keyboard.type('Ada');
    await expect(page.locator('.err'), 'error after typing').toBeHidden();
    await page.keyboard.insertText('a'.repeat(100));
    await expect(page.locator('#name + .err'), 'limit').toHaveText('This field is full: 60 characters fit.');

    await signUp(page, { ...ADA, email: 'ada@example' });
    await expect(page.locator('#email + .err'), 'error under the email').toHaveText('Add the end of your email, like .com.');
    await expect(field(page, 'Email'), 'where to go on').toBeFocused();
    expect(signups(app), 'stored sign-ups').toEqual([]);

    const unusual = { ...ADA, email: "o'neil+web@mail.xn--p1ai.museum" };
    await signUp(page, unusual);
    await signedUp(page, 'Ada', '15:00');
    expect(signups(app), 'stored sign-ups').toEqual([unusual]);

    // WHEN saving fails once, THEN the page works; twice, it says when to come back; on a copy that never saves, only that
    let fails = 1;
    app.expectError(/status of 503/);
    await page.route('**/_bp/state/v1', (route) => (fails-- > 0 ? route.fulfill({ status: 503 }) : route.fallback()));
    await page.reload();
    await signedUp(page, 'Ada', '15:00');
    fails = 2;
    await page.reload();
    await expect(page.locator('#note'), 'reason').toHaveText('Signing up is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await expect(page.locator('#note'), 'reason').toHaveText('This copy does not collect sign-ups.');
    await expect(page.locator('.lead'), 'intro').toHaveText('Two sessions on Saturday.', { useInnerText: true });
    await expect(page.locator('#signup'), 'form').toBeHidden();
});
