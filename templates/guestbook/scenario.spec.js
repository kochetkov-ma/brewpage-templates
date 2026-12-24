import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const message = (page) => page.getByLabel('Your message');
const sign = (page) => page.getByRole('button', { name: 'Sign' });
const saved = (app) => app.entries('guestbook').map((entry) => entry.value);

// A note shows who signed, the message and when; `own` marks the visitor's own notes.
const own = 'just now · you';
const note = (who, text, when = 'just now') => `${who} ${text} ${when}`;

// Shown letter by letter. Run as markup, the image would end the test: it asks for a file that is not there.
const MARKUP = '<img src="x" onerror="alert(1)"> <i>Hi</i> &amp; bye';

// The whole wall, newest first, and the number beside its title. The page draws them last: it is ready then.
async function wall(page, count, notes) {
    await expect(page.locator('#wall li'), 'notes on the wall').toHaveText(notes, { useInnerText: true });
    await expect(page.locator('#count'), 'number of messages').toHaveText(count);
}

// The page reads the totals every 5 seconds: moves its clock on to the next reading and waits for that.
const nextTotals = (page) => Promise.all([page.waitForResponse(/_stats/), page.clock.fastForward(7_000)]);
async function leave(page, who, text, press = 'click') {
    await page.getByLabel('Your name').fill(who);
    await message(page).fill(text);
    await sign(page)[press]();
}
// Remove asks first: the second press counts half a second later.
async function removeRow(page, row) {
    await row.getByRole('button', { name: 'Remove' }).click();
    await page.clock.fastForward(500);
    await row.getByRole('button', { name: 'Sure?' }).click();
}
const byTouch = (page, who, text) => leave(page, who, text, 'tap');
const byKeyboard = async (page, who, text) => {
    for (const key of ['Tab', ...who, 'Tab', ...text, 'Tab', 'Enter']) await page.keyboard.press(key);
};

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: a message lands on the wall and stays after a reload`, async ({ app }) => {
        // GIVEN a book nobody has signed
        const page = await app.open({ width, theme });
        await wall(page, 'No messages yet', ['Your message will show here.']);
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor signs, THEN the message is on the wall, also after a reload, and the form is free for another one
        await act(page, 'Ada', 'What a party!');
        await expect(page.locator('#status'), 'notice').toHaveText('Thanks, Ada! Your message is in the guestbook.');
        await wall(page, '1 message', [note('Ada', 'What a party!', own)]);
        await expect(sign(page), 'the pressed button').toBeFocused();
        await expect(page.locator('.fly'), '+1 over the count').toHaveCount(0);
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await expect(page.getByLabel('Your name'), 'name').toHaveValue('Ada');
        await wall(page, '1 message', [note('Ada', 'What a party!', own)]);
        expect(saved(app), 'stored messages').toEqual([{ name: 'Ada', text: 'What a party!' }]);
    });
}

test('two visitors share one wall, the author removes a message', async ({ app }) => {
    // GIVEN Ada signed
    const phone = { width: 375, theme: 'light' };
    const ada = await app.visitor('ada', phone);
    await leave(ada, 'Ada', 'What a party!');
    await wall(ada, '1 message', [note('Ada', 'What a party!', own)]);

    // WHEN Ben opens the page and signs, THEN his message comes first, marked as his own, and nothing of the author's shows
    const ben = await app.visitor('ben', phone);
    await wall(ben, '1 message', [note('Ada', 'What a party!')]);
    await leave(ben, 'Ben', 'Save me some cake.');
    await wall(ben, '2 messages', [note('Ben', 'Save me some cake.', own), note('Ada', 'What a party!')]);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN the author opens the page, THEN every message is listed, the newest first
    const author = await app.owner({ ...phone, now: Date.now() });
    const rows = author.locator('#owner-list li'), top = rows.first().getByRole('button');
    await expect(rows, 'all messages').toHaveText([/^Ben Save me some cake\.visitor \w{6} · .+Remove$/, /^Ada What a party!visitor \w{6} · .+Remove$/]);
    await app.shot('375-light-author');

    // WHEN Ben signs again, THEN the author's list follows by itself and the focus stays on its row
    await top.focus();
    await leave(ben, 'Ben', 'And music!');
    await wall(ben, '3 messages', [note('Ben', 'And music!', own), note('Ben', 'Save me some cake.', own), note('Ada', 'What a party!')]);
    await nextTotals(author);
    await expect(rows, 'all messages').toHaveText([/^Ben And music!/, /^Ben Save/, /^Ada /]);
    await expect(rows.nth(1).getByRole('button'), 'the same Remove').toBeFocused();
    await author.clock.fastForward(500); // Rows that have just moved take no press for half a second.

    // WHEN the author presses Remove twice, quickly, THEN it only asks, and the question goes away again
    await top.dblclick();
    await expect(top, 'button after a double press').toHaveText('Sure?');
    await author.clock.fastForward(4_000);
    await expect(top, 'button after 4 seconds').toHaveText('Remove');

    // WHEN the author confirms at the lower edge without a connection, THEN the reason comes into sight in that row
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.context().setOffline(true);
    await top.evaluate((el) => el.scrollIntoView({ block: 'end' }));
    await removeRow(author, rows.first());
    await expect(rows.first().getByText("Couldn't reach BrewPage. Check your connection and try again."), 'reason in the row').toBeInViewport({ ratio: 1 });
    await author.context().setOffline(false);

    // WHEN the author confirms again half a second after the first press, THEN exactly that message goes
    await removeRow(author, rows.first());
    await expect(author.locator('#status', { hasText: /^Removed\.$/ }), 'notice').toBeInViewport({ ratio: 1 });
    await expect(rows, 'all messages').toHaveText([/^Ben Save/, /^Ada /]);
    await expect(top, 'the next Remove').toBeFocused();
    await wall(author, '2 messages', [note('Ben', 'Save me some cake.'), note('Ada', 'What a party!')]);
    expect(saved(app), 'stored messages').toEqual([{ name: 'Ada', text: 'What a party!' }, { name: 'Ben', text: 'Save me some cake.' }]);
});

test('an early visitor finds the own message behind the newer ones, markup stays plain text', async ({ app }) => {
    // GIVEN Ada signed first and 21 messages of Ben's followed
    const ada = await app.visitor('ada', { width: 375 });
    await leave(ada, 'Ada', 'First!');
    await wall(ada, '1 message', [note('Ada', 'First!', own)]);
    const ben = await app.visitor('ben');
    await ben.evaluate(async (markup) => {
        const book = (await window.bp.state()).col('guestbook');
        for (let i = 1; i <= 21; i++) await book.add({ name: '<b>Ben</b>', text: `${i} ${markup}` });
    }, MARKUP);
    const newest = Array.from({ length: 21 }, (_, i) => note('<b>Ben</b>', `${21 - i} ${MARKUP}`));

    // WHEN she comes back, THEN the newest 20 show, and the rest on a press of Show more, also after she signs again
    await ada.reload();
    await wall(ada, '22 messages', newest.slice(0, 20));
    const more = ada.getByRole('button', { name: 'Show more' });
    await more.press('Enter');
    await expect(more, 'nothing more to show').toBeHidden();
    await expect(ada.locator('#wall li').nth(20), 'first of the older messages').toBeFocused();
    await leave(ada, 'Ada', 'Last!');
    await wall(ada, '23 messages', [note('Ada', 'Last!', own), ...newest, note('Ada', 'First!', own)]);
});

test('a message that does not fit or is not saved says why, and nothing typed is lost', async ({ app }) => {
    // WHEN more text goes in than fits, THEN the page says so, below the button: it keeps its place
    const page = await app.open({ width: 375 });
    await wall(page, 'No messages yet', ['Your message will show here.']);
    const error = page.locator('.err');
    await message(page).click();
    await page.keyboard.insertText('la '.repeat(100));
    await expect(message(page), 'what fits').toHaveValue('la '.repeat(100).slice(0, 280));
    await expect(page.locator('.row + .err'), 'error under the button').toHaveText('This field is full: 280 characters fit.');

    // WHEN the visitor signs with only spaces for a message, THEN the page asks for one until something is typed
    await leave(page, 'Ada', '   ');
    await expect(error, 'error under the button').toHaveText('Add a message first.');
    await app.shot('375-light-error');
    await message(page).fill('What a party!\n\nSee you soon.');
    await expect(error, 'error after typing').toBeHidden();

    // WHEN there is no room, on the page or for this visitor (one code), THEN the reason fits both and the text stays, also after a reload
    await page.route('**/_bp/state/v1/guestbook/*', (route) => route.fulfill({ status: 413, json: { status: 413, code: 'STATE_QUOTA', message: 'There is no room.' } }), { times: 1 });
    app.expectError(/status of 413/);
    await sign(page).click();
    await expect(error, 'error under the button').toHaveText('Not saved: there is no room for more. Each visitor can leave up to 5 messages.');
    await page.reload();
    await expect(message(page), 'message').toHaveValue('What a party!\n\nSee you soon.');
    await expect(page.getByLabel('Your name'), 'name').toHaveValue('Ada');

    // WHEN it is sent again and the visitor types on while it is being saved, THEN the note shows its lines and the new text stays
    await page.route('**/_bp/state/v1/guestbook/*', (route) => message(page).fill('One more thing').then(() => route.continue()), { times: 1 });
    await sign(page).click();
    await wall(page, '1 message', [/^Ada\s+What a party!\n\nSee you soon\.\s+just now · you$/]);
    await expect(message(page), 'message').toHaveValue('One more thing');

    // WHEN the page is reloaded while that one is being saved, THEN it is on the wall and no longer in the field, so nobody signs it twice
    await page.route('**/_bp/state/v1/guestbook/*', (route) => route.fetch().then(() => page.reload()), { times: 1 });
    await sign(page).click();
    await wall(page, '2 messages', [note('Ada', 'One more thing', own), /^Ada\s+What a party!\n\nSee you soon\.\s+just now · you$/]);
    await expect(message(page), 'message').toHaveValue('');
});

test('a copy that cannot save says so and invites nobody to sign', async ({ app }) => {
    const page = await app.open({ width: 375 });
    // WHEN saving fails once, THEN the page works; twice, it says when to come back; on a copy that never saves, only that
    const fails = (times) => page.route('**/_bp/state/v1', (route) => (times-- > 0 ? route.fulfill({ status: 503 }) : route.fallback())).then(() => page.reload());
    app.expectError(/status of 503/);
    await fails(1);
    await wall(page, 'No messages yet', ['Your message will show here.']);
    await fails(2);
    await expect(page.locator('#note'), 'short failure').toHaveText('Signing is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await expect(page.locator('#note'), 'no saving at all').toHaveText('This copy does not collect messages.');
    await expect(page.locator('.lead, form, #wall-box, #privacy').filter({ visible: true }), 'invitation, form, wall, line about saving').toHaveCount(0);
});

// The page as BrewPage demonstrates it: in a frame, with the list of demo.json.
test.describe('with the settings of demo.json', () => {
    test.use({ demo: true });
    test('visitors see the total but only their own messages, the author sees them all', async ({ app }) => {
        const author = await app.owner({ width: 375 });
        await expect.poll(() => author.locator('#owner-h, #owner-status').evaluateAll(([title, line]) => (title.scrollIntoView({ block: 'end' }), line.getBoundingClientRect().top >= title.getBoundingClientRect().bottom && line.textContent)), 'line of the empty list, below the title').toBe('No messages yet.');
        const ada = (await app.open({ width: 375, framed: true })).frameLocator('iframe');
        await wall(ada, 'No messages yet', ['Your message will show here.']);
        await app.shot('375-light-framed');
        await leave(ada, 'Ada', 'What a party!');
        await wall(ada, '1 message', [note('Ada', 'What a party!', own)]);
        const ben = await app.visitor('ben');
        await wall(ben, '1 message', ['Only your own messages show here.']);
        await leave(ben, '<b>Ben</b>', MARKUP);
        await wall(ben, '2 messages', [note('<b>Ben</b>', MARKUP, own), 'Only your own messages show here.']);
        const all = [`<b>Ben</b> ${MARKUP}`, 'Ada What a party!'].map((entry) => new RegExp(`^${RegExp.escape(entry)}visitor `));
        await expect((await app.owner()).locator('#owner-list li'), 'all messages').toHaveText(all);
    });
});
