import { expect, matrix, test } from '../../tests/fixtures.js';

const PHONE = { width: 375 };
const SAVE = '**/_bp/state/v1/guestbook/*';
// Shown letter by letter. Run as markup, the image would end the test: it asks for a file that is not there.
const MARKUP = '<img src="x" onerror="alert(1)"> <i>Hi</i> &amp; bye';

// `page` below is a page or the frame around it: both find elements the same way.
const yourName = (page) => page.getByLabel('Your name');
const message = (page) => page.getByLabel('Your message');
const sign = (page) => page.getByRole('button', { name: 'Sign' });
const saved = (app) => app.entries('guestbook').map((entry) => entry.value);

// A note shows who signed, the message and when; `own` marks the visitor's own notes.
const own = 'just now · you';
const note = (who, text, when = 'just now') => `${who} ${text} ${when}`;

// The whole wall, newest first, and the number beside its title. The page draws them last: it is ready then.
async function wall(page, count, notes) {
    await expect(page.locator('#wall li'), 'notes on the wall').toHaveText(notes, { useInnerText: true });
    await expect(page.locator('#count'), 'number of messages').toHaveText(count);
}

async function leave(page, who, text, press = 'click') {
    await yourName(page).fill(who);
    await message(page).fill(text);
    await sign(page)[press]();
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
        await expect(message(page), 'message').toHaveValue('');
        await expect(sign(page), 'the pressed button').toBeFocused();
        await expect(page.locator('.fly'), '+1 over the count').toHaveCount(0);
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await wall(page, '1 message', [note('Ada', 'What a party!', own)]);
        await expect(yourName(page), 'name').toHaveValue('Ada');
        expect(saved(app), 'stored messages').toEqual([{ name: 'Ada', text: 'What a party!' }]);
    });
}

test('two visitors share one wall, the author removes a message', async ({ app }) => {
    // GIVEN Ada signed
    const ada = await app.visitor('ada', { now: Date.now() });
    await leave(ada, 'Ada', 'What a party!');
    await wall(ada, '1 message', [note('Ada', 'What a party!', own)]);

    // WHEN she comes back to the tab after 40 minutes, THEN the age has gone on; under a resting mouse the next reading does the same
    const back = async (minutes) => {
        await ada.clock.setSystemTime(Date.now() + minutes * 60_000);
        await ada.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    };
    const aged = (minutes) => wall(ada, '1 message', [note('Ada', 'What a party!', `${minutes} min ago · you`)]);
    await ada.clock.pauseAt(Date.now() + 1_000); // The page reads nothing until the clock moves on below.
    await back(40);
    await aged(40);
    await ada.locator('#wall').hover();
    await ada.clock.setSystemTime(Date.now() + 50 * 60_000);
    await ada.clock.fastForward(7_000);
    await aged(50);

    // WHEN Ben opens the page and signs, THEN his message comes first, marked as his own, and nothing of the author's shows
    const ben = await app.visitor('ben', PHONE);
    await wall(ben, '1 message', [note('Ada', 'What a party!')]);
    await leave(ben, 'Ben', 'Save me some cake.');
    await wall(ben, '2 messages', [note('Ben', 'Save me some cake.', own), note('Ada', 'What a party!')]);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN the author opens the page, THEN every message is listed, the newest first
    const author = await app.owner({ ...PHONE, now: Date.now() }), rows = author.locator('#owner-list li');
    await expect(rows, 'all messages').toHaveText([/^Ben Save me some cake\.visitor \w{6} · .+Remove$/, /^Ada What a party!visitor \w{6} · .+Remove$/]);
    await app.shot('375-light-author');

    // WHEN the author removes Ben's message, after a slip and a lost connection, THEN exactly that message goes
    await app.nearlyRemoveRow(author, rows.first());
    await app.removeRow(author, rows.first());
    await expect(author.locator('#status', { hasText: /^Removed\.$/ }), 'notice').toBeInViewport({ ratio: 1 });
    await expect(rows, 'messages left').toHaveText([/^Ada What a party!/]);
    await expect(rows.getByRole('button'), 'the next Remove').toBeFocused();
    await wall(author, '1 message', [note('Ada', 'What a party!')]);
    expect(saved(app), 'stored messages').toEqual([{ name: 'Ada', text: 'What a party!' }]);

    // WHEN Ben comes back and signs again, THEN the author's list follows with the next reading and the focus stays on Ada's Remove
    await ben.reload();
    await leave(ben, 'Ben', 'And music!');
    await wall(ben, '2 messages', [note('Ben', 'And music!', own), note('Ada', 'What a party!')]);
    await author.clock.fastForward(7_000);
    await expect(rows, 'all messages').toHaveText([/^Ben And music!/, /^Ada What a party!/]);
    await expect(rows.last().getByRole('button'), 'Remove of the same message').toBeFocused();
});

test('an early visitor finds the own message behind the newer ones, markup stays plain text', async ({ app }) => {
    // GIVEN Ada signed first and 21 messages of Ben's followed
    const ada = await app.visitor('ada', PHONE);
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
    const last = ada.locator('#wall li').nth(19), top = () => last.evaluate((li) => Math.round(li.getBoundingClientRect().top));
    await more.evaluate((el) => el.scrollIntoView({ block: 'end' }));
    const before = await top();
    await more.click();
    await expect(more, 'nothing more to show').toBeHidden();
    await expect(ada.locator('#wall li').nth(20), 'where to go on').toBeFocused();
    expect(await top(), 'place of the note read last').toBe(before);
    await leave(ada, 'Ada', 'Last!');
    await wall(ada, '23 messages', [note('Ada', 'Last!', own), ...newest, note('Ada', 'First!', own)]);
});

test('a message that is not saved says why and is never lost; a copy that cannot save invites nobody to sign', async ({ app }) => {
    const page = await app.open(PHONE), error = page.locator('.err'), text = 'What a party!\n\nSee you soon.';
    const first = /^Ada\s+What a party!\n\nSee you soon\.\s+just now · you$/;

    // WHEN the visitor signs with only spaces for a message, THEN the page asks for one until something is typed
    await leave(page, 'Ada', '   ');
    await expect(error, 'error under the button').toHaveText('Add a message first.');
    await app.shot('375-light-error');
    await message(page).fill(text);
    await expect(error, 'error after typing').toBeHidden();

    // WHEN there is no room, on the page or for this visitor (one code), THEN the reason fits both and the text stays, also after a reload
    await app.refuse(page, SAVE, { method: 'PUT', status: 413, json: { code: 'STATE_QUOTA', message: 'There is no room.' } });
    await sign(page).click();
    await expect(error, 'error under the button').toHaveText('Not saved: there is no room for more. Each visitor can leave up to 5 messages.');
    await page.reload();
    await expect(message(page), 'message').toHaveValue(text);
    await expect(yourName(page), 'name').toHaveValue('Ada');

    // WHEN it is sent again and the visitor types on while it is being saved, THEN the note shows its lines and the new text stays
    const goes = await app.hold(page, SAVE, { method: 'PUT', times: 1 });
    await sign(page).click();
    await message(page).fill('One more thing');
    goes();
    await wall(page, '1 message', [first]);
    await expect(message(page), 'message').toHaveValue('One more thing');

    // WHEN the page is reloaded while that one is being saved, THEN it is on the wall and no longer in the field, so nobody signs it twice
    await app.hold(page, SAVE, { method: 'PUT', answer: true });
    await sign(page).click();
    await expect.poll(() => saved(app).map((entry) => entry.text), 'stored messages').toEqual([text, 'One more thing']);
    await page.reload();
    await wall(page, '2 messages', [note('Ada', 'One more thing', own), first]);
    await expect(message(page), 'message').toHaveValue('');

    // WHEN saving fails once, THEN the page works; for longer, it says when to come back; on a copy that never saves, only that
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await wall(page, '2 messages', [note('Ada', 'One more thing', own), first]);
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await expect(page.locator('#note'), 'short failure').toHaveText('Signing is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await expect(page.locator('#note'), 'no saving at all').toHaveText('This copy does not collect messages.');
    await expect(page.locator('.lead, form, #wall-box, #privacy').filter({ visible: true }), 'invitation, form, wall, line about saving').toHaveCount(0);
});

// The page as BrewPage demonstrates it: in a frame, with the list of demo.json.
test.describe('with the settings of demo.json', () => {
    test.use({ demo: true });
    test('visitors see the total but only their own messages, the author sees them all', async ({ app }) => {
        const author = await app.owner(PHONE), ada = (await app.open({ ...PHONE, framed: true })).frameLocator('iframe');
        await expect(author.locator('#owner-status'), 'empty list').toHaveText('No messages yet.');
        await wall(ada, 'No messages yet', ['Your message will show here.']);
        await app.shot('375-light-framed');
        await leave(ada, 'Ada', 'What a party!');
        await wall(ada, '1 message', [note('Ada', 'What a party!', own)]);

        // WHEN Ben comes, THEN he sees only the total, and the author sees both messages, as typed
        const ben = await app.visitor('ben', PHONE);
        await wall(ben, '1 message', ['Only your own messages show here.']);
        await leave(ben, '<b>Ben</b>', MARKUP);
        await wall(ben, '2 messages', [note('<b>Ben</b>', MARKUP, own), 'Only your own messages show here.']);
        await author.reload();
        const all = [`<b>Ben</b> ${MARKUP}`, 'Ada What a party!'].map((entry) => new RegExp(`^${RegExp.escape(entry)}visitor `));
        await expect(author.locator('#owner-list li'), 'all messages').toHaveText(all);
    });
});
