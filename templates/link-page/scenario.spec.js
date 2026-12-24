import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const email = (page) => page.getByLabel('Your email');
const subscribers = (app) => app.entries('subscribers').map((entry) => entry.value.email);

// Reduced motion shows the drawn twigs at once instead of growing them.
const PHONE = { width: 375, theme: 'light', reducedMotion: true };
const EXAMPLES = 'https://brewpage.app/examples/link-page/';
const LINKS = [
    ['Portfolio Book covers, maps and magazine work', 'portfolio.html'],
    ['Print shop Signed A4 and A3 prints', 'print-shop.html'],
    ['Sketchbook A new page from the studio every week', 'sketchbook.html'],
    ['Write to me Commissions and school visits', 'contact.html'],
];

// Join stays disabled until the page can save, so "enabled" means the page is ready.
async function ready(page, count) {
    await expect(button(page, 'Join'), 'page is ready').toBeEnabled();
    await expect(page.locator('#subs'), 'subscribers').toHaveText(count);
}

async function join(page, address, save = 'Join') {
    await email(page).fill(address);
    await button(page, save).click();
}

// The page reads the totals every 5 seconds: moves its clock on to the next reading and waits for that.
const nextTotals = (page) => Promise.all([page.waitForResponse(/_stats/), page.clock.fastForward(7_000)]);
// Remove and Leave ask first: the second press counts half a second later.
async function sure(page, name) {
    await button(page, name).press('Enter');
    await page.clock.fastForward(500);
    await button(page, `Sure? ${name}`).press('Enter');
}

async function joined(page, address, count) {
    await expect(page.locator('#done'), 'confirmation').toHaveText(`You're on the list: ${address}. Use Update to change it.`);
    await expect(button(page, 'Update'), 'can be changed').toBeEnabled();
    await expect(button(page, 'Update'), 'nothing to update yet').toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(page.locator('#subs'), 'subscribers').toHaveText(count);
}

// The phone's own keyboard sends the form too.
const byTouch = (page) => email(page).fill('ada@example.com').then(() => email(page).press('Enter'));
// Four links come first, then the field.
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
        await expect(page.locator('#status'), 'notice').toHaveText("Thanks! You're on the list.");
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

test('two visitors join, one changes the address; the author copies the list and removes an address', async ({ app }) => {
    // GIVEN Ada is on the list
    const ada = await app.visitor('ada', PHONE);
    await join(ada, 'ada@example.com');
    await joined(ada, 'ada@example.com', '1 subscriber');

    // WHEN Ben opens the page and joins, THEN he is counted; nothing of the author's shows
    const ben = await app.visitor('ben', PHONE);
    await ready(ben, '1 subscriber');
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    await join(ben, 'ben@example.com');
    await joined(ben, 'ben@example.com', '2 subscribers');

    // WHEN Ada sends another address, THEN it replaces her first one
    await ada.reload();
    await joined(ada, 'ada@example.com', '2 subscribers');
    await email(ada).fill('ada@work.example');
    await expect(button(ada, 'Update'), 'another address').toHaveCSS('background-color', 'rgb(180, 72, 31)');
    await button(ada, 'Update').click();
    await expect(ada.locator('#status'), 'notice').toHaveText('Your address is saved.');
    await joined(ada, 'ada@work.example', '2 subscribers');
    expect(subscribers(app), 'stored addresses').toEqual(['ada@work.example', 'ben@example.com']);

    // WHEN the author opens the page, THEN every address is listed, the last changed first, and can be copied
    const author = await app.owner({ ...PHONE, now: Date.now() });
    await author.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    const rows = author.locator('#owner-list li');
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(rows, 'all addresses').toHaveText([/^ada@work\.example.+Remove$/, /^ben@example\.com.+Remove$/]);
    await app.shot('375-light-author');
    await button(author, 'Copy emails').click();
    await expect(author.locator('#owner-status'), 'answer to Copy').toHaveText('Copied 2 emails.');
    expect(await author.evaluate(() => navigator.clipboard.readText()), 'clipboard').toBe('ada@work.example\nben@example.com');

    // WHEN Cleo joins and leaves, THEN the list follows by itself; the focus stays on Ada's row
    await button(author, 'Remove ada@work.example').focus();
    const cleo = await app.visitor('cleo', { ...PHONE, now: Date.now() });
    await join(cleo, 'cleo@example.com');
    await joined(cleo, 'cleo@example.com', '3 subscribers');
    await nextTotals(author);
    await expect(rows, 'all addresses').toHaveText([/^cleo@example/, /^ada@/, /^ben@/]);
    await button(cleo, 'Leave the list').dblclick();
    await cleo.clock.fastForward(4_000);
    await sure(cleo, 'Leave the list');
    await ready(cleo, '2 subscribers');
    await nextTotals(author);
    await expect(rows, 'all addresses').toHaveText([/^ada@/, /^ben@/]);
    await expect(button(author, 'Remove ada@work.example'), 'the same Remove').toBeFocused();
    // WHEN the author presses Remove twice, quickly, THEN it only asks, and the question goes away again
    await author.clock.fastForward(500);
    await button(author, 'Remove ada@work.example').dblclick();
    await expect(button(author, 'Sure? Remove ada@work.example'), 'question').toHaveText('Sure?');
    await author.clock.fastForward(4_000);
    await expect(button(author, 'Remove ada@work.example'), 'button after 4 seconds').toHaveText('Remove');
    expect(subscribers(app), 'stored addresses').toEqual(['ada@work.example', 'ben@example.com']);
    // WHEN the server cannot be reached, THEN the reason comes into sight in the row that was pressed
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.context().setOffline(true);
    await sure(author, 'Remove ada@work.example');
    await expect(rows.first().getByText("Couldn't reach BrewPage. Check your connection and try again."), 'reason in the row').toBeInViewport({ ratio: 1 });
    await author.context().setOffline(false);
    // WHEN the author confirms half a second after the first press, THEN only Ada's address goes
    await sure(author, 'Remove ada@work.example');
    await expect(rows, 'all addresses').toHaveText([/^ben@/]);
    await expect(button(author, 'Remove ben@example.com'), 'the next Remove').toBeFocused();
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    expect(subscribers(app), 'stored addresses').toEqual(['ben@example.com']);
    await ada.reload();
    await ready(ada, '1 subscriber');
});

test('Show more brings the rest of a long list, each address once', async ({ app }) => {
    // GIVEN 51 addresses, one more than the author sees at first
    const author = await app.owner();
    await author.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    const names = Array.from({ length: 51 }, (_, i) => `reader${i + 1}`);
    await author.evaluate(async (all) => {
        const list = (await window.bp.state()).col('subscribers');
        for (const name of all) await list.set(name, { email: `${name}@example.com` });
    }, names);
    await author.reload();
    const rows = author.locator('#owner-list li');
    await expect(rows, 'addresses at first').toHaveCount(50);
    await rows.last().scrollIntoViewIfNeeded();
    await expect(author.getByRole('heading', { name: 'Mina Costa' }), 'left column beside the list').not.toBeInViewport();
    // WHEN the author copies them, THEN the answer says that there are more
    await button(author, 'Copy emails').click();
    await expect(author.locator('#owner-status'), 'answer to Copy').toHaveText('Copied 50 emails. Press Show more first to copy all.');
    // WHEN the author asks for more, THEN the first address of all comes last, nothing more is offered and all can be copied
    await button(author, 'Show more').click();
    await expect(rows, 'all addresses').toHaveText(names.toReversed().map((name) => new RegExp(`^${name}@`)));
    await expect(button(author, 'Show more'), 'no further page').toBeHidden();
    await button(author, 'Copy emails').click();
    await expect(author.locator('#owner-status'), 'answer to Copy').toHaveText('Copied 51 emails.');
});

test('a wrong address stops at the field, a refused one gets the reason and survives a reload; joining and leaving by keyboard', async ({ app }) => {
    const page = await app.open({ ...PHONE, now: Date.now() });
    await ready(page, 'Be the first to join');
    await join(page, 'ada at example');
    await expect(email(page), 'where to go on').toBeFocused();
    // WHEN the server refuses the address, THEN its reason stands under the button, which is free for the next try
    const json = { status: 429, message: 'Too many saves. Wait a minute.' };
    await page.route('**/_bp/state/v1/subscribers/me', (route) => route.fulfill({ status: 429, json }), { times: 1 });
    app.expectError(/status of 429/);
    await join(page, 'ada@example.com');
    await expect(page.locator('.err'), 'error under the button').toHaveText('Too many saves. Wait a minute.');
    await expect(button(page, 'Join'), 'the pressed button').toBeFocused();
    await app.shot('375-light-error');
    // WHEN the visitor reloads, joins and leaves by keyboard, THEN the address was still there and the focus is where the form goes on
    await page.reload();
    await button(page, 'Join').press('Enter');
    await expect(button(page, 'Update'), 'the pressed button').toBeFocused();
    await sure(page, 'Leave the list');
    await expect(page.locator('#status'), 'notice').toHaveText("You're off the list.");
    await ready(page, 'Be the first to join');
    await expect(button(page, 'Join'), 'what is left of the form').toBeFocused();
    expect(subscribers(app), 'stored addresses').toEqual([]);
});

test('works inside a frame on another page; a copy that cannot save says so and invites nobody', async ({ app }) => {
    const small = await app.open({ ...PHONE, width: 320 });
    await ready(small, 'Be the first to join');
    const edges = await small.locator('.news-head > *').evaluateAll((all) => all.map((part) => part.getBoundingClientRect()).map(({ left, right }) => left >= 20 && right <= 300));
    expect(edges, 'title and count stay in their column').toEqual([true, true]);
    const framed = await app.open({ ...PHONE, framed: true }), links = framed.frameLocator('iframe');
    await ready(links, 'Be the first to join');
    await app.shot('375-light-framed');
    await join(links, 'ada@example.com');
    await joined(links, 'ada@example.com', '1 subscriber');

    const page = await app.visitor('ben', PHONE);
    await ready(page, '1 subscriber');
    const fails = (times) => page.route('**/_bp/state/v1', (route) => (times-- > 0 ? route.fulfill({ status: 503 }) : route.fallback())).then(() => page.reload());
    app.expectError(/status of 503/);
    await fails(1);
    await ready(page, '1 subscriber');
    await fails(2);
    await expect(page.locator('#news-box'), 'short failure').toHaveText('Monthly newsletter Joining is not available right now. Reload the page or try again later.', { useInnerText: true });
    await app.withoutPageData(page);
    await expect(page.locator('#news-box'), 'no saving at all').toHaveText('Monthly newsletter This copy does not collect sign-ups.', { useInnerText: true });
    await expect(page.locator('#privacy'), 'sentence about saving').toBeHidden();
});
