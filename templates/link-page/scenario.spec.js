import { expect, matrix, test } from '../../tests/fixtures.js';

// Reduced motion shows the drawn twigs at once instead of growing them.
const PHONE = { width: 375, reducedMotion: true };
const EXAMPLES = 'https://brewpage.app/examples/link-page/';
const LINKS = [
    ['Portfolio Book covers, maps and magazine work', 'portfolio.html'],
    ['Print shop Signed A4 and A3 prints', 'print-shop.html'],
    ['Sketchbook A new page from the studio every week', 'sketchbook.html'],
    ['Write to me Commissions and school visits', 'contact.html'],
];

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const email = (page) => page.getByLabel('Your email');
const notice = (page, text) => expect(page.locator('#status'), 'notice').toHaveText(text);
const subscribers = (app) => app.entries('subscribers').map((entry) => entry.value.email);

// Join stays disabled until the page can save, so "enabled" means the page is ready.
async function ready(page, count) {
    await expect(button(page, 'Join'), 'page is ready').toBeEnabled();
    await expect(page.locator('#subs'), 'subscribers').toHaveText(count);
}

async function join(page, address, save = 'Join') {
    await email(page).fill(address);
    await button(page, save).click();
}

async function joined(page, address, count) {
    await expect(page.locator('#done'), 'confirmation').toHaveText(`You're on the list: ${address}. Use Update to change it.`);
    await expect(button(page, 'Update'), 'can be changed').toBeEnabled();
    await expect(page.locator('#subs'), 'subscribers').toHaveText(count);
}

// The page reads the totals every 5 seconds: moves its clock on to the next reading and waits for that.
const nextTotals = (page) => Promise.all([page.waitForResponse(/_stats/), page.clock.fastForward(7_000)]);

// The phone's own keyboard sends the form too; by Tab, four links come before the field.
const byTouch = (page) => email(page).fill('ada@example.com').then(() => email(page).press('Enter'));
const byKeyboard = async (page) => {
    for (const key of [...LINKS.map(() => 'Tab'), 'Tab', ...'ada@example.com', 'Enter']) await page.keyboard.press(key);
};

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: joining the newsletter is saved and stays after a reload`, async ({ app }) => {
        // GIVEN a newsletter nobody has joined
        const page = await app.open({ width, theme, reducedMotion: true });
        await ready(page, 'Be the first to join');
        await app.shot(`${width}-${theme}-start`);
        // WHEN the visitor leaves an address
        await act(page);
        // THEN the page confirms it and counts it, also after a reload
        await notice(page, "Thanks! You're on the list.");
        await joined(page, 'ada@example.com', '1 subscriber');
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await joined(page, 'ada@example.com', '1 subscriber');
        await expect(email(page), 'saved address').toHaveValue('ada@example.com');
        expect(subscribers(app), 'stored addresses').toEqual(['ada@example.com']);
    });
}

test('every link opens its page in a new tab', async ({ app }) => {
    // The pages behind the links are answered here: tests reach no outside host.
    const page = await app.open(PHONE);
    await page.context().route(`${EXAMPLES}*`, (route) => route.fulfill({ contentType: 'text/html', body: 'Example page' }));
    for (const [name, file] of LINKS) {
        const press = page.getByRole('link', { name, exact: true }).tap();
        const [tab] = await Promise.all([page.context().waitForEvent('page'), press]);
        await expect(tab, `address behind "${name}"`).toHaveURL(EXAMPLES + file);
        await tab.close();
    }
});

test('two visitors join, one changes the address and leaves; the author copies the list and removes an address', async ({ app }) => {
    // GIVEN Ada is on the list
    const ada = await app.visitor('ada', { ...PHONE, now: Date.now() });
    await join(ada, 'ada@example.com');
    await joined(ada, 'ada@example.com', '1 subscriber');
    // WHEN Ben opens the page and joins, THEN he is counted; nothing of the author's shows
    const ben = await app.visitor('ben', PHONE);
    await ready(ben, '1 subscriber');
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await join(ben, 'ben@example.com');
    await joined(ben, 'ben@example.com', '2 subscribers');
    // WHEN Ada sends another address, THEN it replaces her first one
    await join(ada, 'ada@work.example', 'Update');
    await notice(ada, 'Your address is saved.');
    await joined(ada, 'ada@work.example', '2 subscribers');
    expect(subscribers(app), 'stored addresses').toEqual(['ada@work.example', 'ben@example.com']);
    // WHEN the author opens the page, THEN every address is listed, the last changed first, and can be copied
    const author = await app.owner({ ...PHONE, now: Date.now() }), rows = author.locator('#owner-list li'), answer = author.locator('#owner-status');
    await author.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await expect(rows, 'all addresses').toHaveText([/^ada@work\.example.+Remove$/, /^ben@example\.com.+Remove$/]);
    await app.shot('375-light-author');
    await button(author, 'Copy emails').click();
    await expect(answer, 'answer to Copy').toHaveText('Copied 2 emails.');
    expect(await author.evaluate(() => navigator.clipboard.readText()), 'clipboard').toBe('ada@work.example\nben@example.com');
    // WHEN the author removes Ada's address, after a slip and a lost connection, THEN exactly that one goes
    await app.nearlyRemoveRow(author, rows.first());
    await app.removeRow(author, rows.first());
    await expect(rows, 'addresses left').toHaveText([/^ben@/]);
    await expect(rows.getByRole('button'), 'the next Remove').toBeFocused();
    await expect(answer, 'answer to Remove').toHaveText('Removed.');
    // WHEN Ada joins again, THEN the author's list follows by itself and the focus stays on Ben's Remove
    await ada.reload();
    await ready(ada, '1 subscriber');
    await join(ada, 'ada@example.com');
    await joined(ada, 'ada@example.com', '2 subscribers');
    await nextTotals(author);
    await expect(rows, 'all addresses').toHaveText([/^ada@/, /^ben@/]);
    await expect(rows.last().getByRole('button'), 'Remove of the same address').toBeFocused();
    // WHEN Ada presses Leave twice, quickly, THEN it only asks; the next press takes her off the list
    await button(ada, 'Leave the list').dblclick();
    await ada.clock.fastForward(500);
    await button(ada, 'Sure? Leave the list').click();
    await notice(ada, "You're off the list.");
    await ready(ada, '1 subscriber');
    expect(subscribers(app), 'stored addresses').toEqual(['ben@example.com']);
});

test('Show more brings the rest of a long list, a copy of a part says so', async ({ app }) => {
    // GIVEN 51 addresses, one more than the author sees at first
    const author = await app.owner(), rows = author.locator('#owner-list li'), answer = author.locator('#owner-status');
    await author.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    const names = Array.from({ length: 51 }, (_, i) => `reader${i + 1}`);
    await author.evaluate(async (all) => {
        const list = (await window.bp.state()).col('subscribers');
        for (const name of all) await list.set(name, { email: `${name}@example.com` });
    }, names);
    await author.reload();
    await expect(rows, 'addresses at first').toHaveCount(50);
    await button(author, 'Copy emails').click();
    await expect(answer, 'answer to Copy').toHaveText('Copied 50 emails. Press Show more first to copy all.');
    // WHEN the author asks for more, THEN every address is there once, the first of all last, and Copy takes them all
    await button(author, 'Show more').click();
    await expect(rows, 'all addresses').toHaveText(names.toReversed().map((name) => new RegExp(`^${name}@`)));
    await button(author, 'Copy emails').click();
    await expect(answer, 'answer to Copy').toHaveText('Copied 51 emails.');
});

test('a wrong or refused address stays in the field, also after a reload; a copy that cannot save invites nobody', async ({ app }) => {
    const page = await app.open(PHONE), box = page.locator('#news-box');
    await join(page, 'ada at example');
    await expect(email(page), 'where to go on').toBeFocused();
    // WHEN the server refuses the address, THEN its reason stands under the button, and the address can be sent again after a reload
    await app.refuse(page, '**/_bp/state/v1/subscribers/me', { method: 'PUT', status: 429, json: { message: 'Too many saves. Wait a minute.' } });
    await join(page, 'ada@example.com');
    await expect(page.locator('.err'), 'error under the button').toHaveText('Too many saves. Wait a minute.');
    await app.shot('375-light-error');
    await page.reload();
    await button(page, 'Join').click();
    await joined(page, 'ada@example.com', '1 subscriber');
    // WHEN the page stands in a frame on another page, THEN it works there too
    const framed = (await app.visitor('ben', { ...PHONE, framed: true })).frameLocator('iframe');
    await ready(framed, '1 subscriber');
    await app.shot('375-light-framed');
    await join(framed, 'ben@example.com');
    await joined(framed, 'ben@example.com', '2 subscribers');
    // WHEN saving fails once, THEN the page works; for longer, it says when to come back; on a copy that never saves, only that
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await joined(page, 'ada@example.com', '2 subscribers');
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await expect(box, 'short failure')
        .toHaveText('Monthly newsletter Joining is not available right now. Reload the page or try again later.', { useInnerText: true });
    await app.withoutPageData(page);
    await expect(box, 'no saving at all').toHaveText('Monthly newsletter This copy does not collect sign-ups.', { useInnerText: true });
    await expect(page.locator('#privacy'), 'sentence about saving').toBeHidden();
});
