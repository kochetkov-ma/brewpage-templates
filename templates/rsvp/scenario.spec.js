import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const answer = (page, name) => page.getByLabel(name, { exact: true });
const guests = (page) => page.getByLabel('People with you');
const OFFLINE = "Couldn't reach BrewPage. Check your connection and try again.";
const filled = (page) => page.locator('#rsvp').evaluate(({ elements: { name, coming, guests } }) => [name.value, coming.value, guests.value]);
const rsvps = (app) => app.entries('rsvps').map((entry) => entry.value);

// How many answered yes, maybe and no, the line below them, then the part marked as the visitor's own answer.
async function totals(page, [yes, maybe, no], all, own) {
    await expect(page.locator('.totals li'), 'totals').toHaveText([`${yes}yes`, `${maybe}maybe`, `${no}can't`]);
    await expect(page.locator('#total'), 'all replies').toHaveText(all ? `${all} in all, guests not counted.` : 'No replies yet.');
    await expect(page.locator('.totals li.mine > span'), 'own answer').toHaveText(own);
}

// Send stays disabled until the page can save, so "enabled" means the page is ready.
const ready = (page) => expect(button(page, 'Send reply'), 'page is ready').toBeEnabled();

async function reply(page, coming, save) {
    await answer(page, coming).check();
    await button(page, save).click();
}

async function replied(page, says) {
    await expect(page.locator('#done').filter({ visible: true }), 'confirmation').toHaveText(`${says} Change it above.`);
    await expect(button(page, 'Update my reply'), 'can be changed').toBeEnabled();
}

// The card looks saved only while it holds what is saved; else the line under the button says so.
async function unsaved(page) {
    await expect(page.locator('#done, #hint, #unsaved').filter({ visible: true }), 'line under the button').toHaveText('Your change is not saved yet: press Update my reply.');
    await expect(page.locator('form.in'), 'saved look of the card').toHaveCount(0);
}

// Remove asks first: the second press counts half a second later.
async function removeRow(page, row) {
    await row.getByRole('button').click();
    await page.clock.fastForward(500);
    await row.getByRole('button').click();
}

// The server's answers to `method` for the own entry wait until the returned function is called.
async function late(page, method) {
    const released = Promise.withResolvers();
    await page.route('**/_bp/state/v1/rsvps/me', async (route) => {
        if (route.request().method() !== method) return route.fallback();
        const response = await route.fetch();
        await released.promise;
        return route.fulfill({ response });
    });
    return released.resolve;
}

const byTouch = async (page) => {
    await page.getByLabel('Your name').fill('Ada');
    await answer(page, 'Yes').tap();
    await guests(page).selectOption('+2');
    await button(page, 'Send reply').tap();
};
// Space picks the answer in focus; typing in a closed list picks the line that starts so.
const byKeyboard = async (page) => {
    await page.keyboard.press('Tab');
    await page.keyboard.type('Ada');
    for (const key of ['Tab', 'Space', 'Tab']) await page.keyboard.press(key);
    await page.keyboard.type('+2');
    for (const key of ['Tab', 'Enter']) await page.keyboard.press(key);
};

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: a reply is saved and stays after a reload`, async ({ app }) => {
        // GIVEN an invitation nobody has answered
        const page = await app.open({ width, theme });
        await ready(page);
        await totals(page, [0, 0, 0], '', []);
        await app.shot(`${width}-${theme}-start`);
        const place = () => page.locator('#send, #totals-box').evaluateAll((all) => all.map((el) => el.offsetTop));
        const before = await place();

        // WHEN the visitor says yes and brings two people
        await act(page);

        // THEN the page confirms the reply and counts it, also after a reload with the form still filled in
        await expect(page.locator('#status'), 'notice').toHaveText('Thanks, Ada! Your reply is saved.');
        await expect(page.locator('#status'), 'notice has slid in').toHaveCSS('opacity', '1');
        await replied(page, "Ada: You're coming with 2 guests.");
        await expect(button(page, 'Update my reply'), 'the pressed button').toBeFocused();
        await totals(page, [1, 0, 0], '1 reply', ['yes']);
        await expect.poll(place, 'place of the button and the totals').toEqual(before);
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await replied(page, "Ada: You're coming with 2 guests.");
        await totals(page, [1, 0, 0], '1 reply', ['yes']);
        expect(await filled(page), 'form').toEqual(['Ada', 'yes', '2']);
        expect(rsvps(app), 'stored replies').toEqual([{ name: 'Ada', coming: 'yes', guests: 2 }]);
    });
}

test('two visitors reply, one changes the answer; the author counts heads and removes a reply', async ({ app }) => {
    // GIVEN an author without replies, whose empty list covers no text, and Ada, who comes and brings one person
    const phone = { width: 375, theme: 'light' };
    const box = (await app.owner(phone)).locator('#owner-box');
    await expect.poll(() => box.evaluate(({ children: all, lastElementChild: line }) => [...all].filter((el) => el.getBoundingClientRect().bottom > line.getBoundingClientRect().top).map((el) => el.textContent)), 'the line and what it covers').toEqual(['No replies yet.']);
    const ada = await app.visitor('ada', phone);
    await ada.getByLabel('Your name').fill('Ada');
    await guests(ada).selectOption('+1');
    await reply(ada, 'Yes', 'Send reply');
    await replied(ada, "Ada: You're coming with 1 guest.");

    // WHEN Ben opens the page inside a frame, THEN he sees that somebody comes, but not who
    const ben = (await app.visitor('ben', { ...phone, framed: true })).frameLocator('iframe');
    await ready(ben);
    await totals(ben, [1, 0, 0], '1 reply', []);
    await app.shot('375-light-framed');
    await expect(ben.getByText('Ada'), "Ada's name").toHaveCount(0);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN he can't come, THEN nobody comes with him, whatever he picked before; WHEN he changes to maybe, THEN his one reply moves
    await ben.getByLabel('Your name').fill('Ben');
    await guests(ben).selectOption('+3');
    await reply(ben, "Can't come", 'Send reply');
    await replied(ben, "Ben: You can't come this time.");
    await expect(guests(ben), 'guests of somebody who stays at home').toBeDisabled();
    await totals(ben, [1, 0, 1], '2 replies', ["can't"]);
    await reply(ben, 'Maybe', 'Update my reply');
    await replied(ben, 'Ben: You might come.');
    await totals(ben, [1, 1, 0], '2 replies', ['maybe']);
    expect(rsvps(app), 'stored replies').toEqual([{ name: 'Ada', coming: 'yes', guests: 1 }, { name: 'Ben', coming: 'maybe', guests: 0 }]);

    // WHEN the author opens the page, THEN the guest list names everybody and counts who surely comes
    const author = await app.owner({ ...phone, now: Date.now() });
    const rows = author.locator('#owner-list li'), remove = rows.first().getByRole('button');
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(rows, 'guest list').toHaveText([/^Ada · coming \+1visitor \w{6} · .+Remove$/, /^Ben · maybevisitor \w{6} · .+Remove$/]);
    await expect(author.locator('#people'), 'head count').toHaveText('People coming: 2');
    await app.shot('375-light-author');

    // WHEN Enter is pressed on Remove twice, quickly, THEN it only asks, and the question goes away again
    await author.clock.fastForward(500);
    await remove.press('Enter').then(() => remove.press('Enter'));
    await expect(remove, 'question').toHaveText('Sure?');
    await expect(remove, 'question').toHaveAccessibleName('Sure? Remove the reply of Ada');
    await author.clock.fastForward(4_000);
    await expect(button(author, 'Remove the reply of Ada'), 'after the question').toHaveText('Remove');

    // WHEN Remove cannot reach the server, THEN the reason stands in the row that was pressed
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.context().setOffline(true);
    await removeRow(author, rows.first());
    await expect(rows.first().getByText(OFFLINE), 'reason in the row').toBeInViewport({ ratio: 1 });
    await expect(remove, 'after a failed Remove').toHaveText('Remove');
    await author.context().setOffline(false);

    // WHEN it is pressed again half a second after the question, THEN exactly this reply goes
    await removeRow(author, rows.first());
    await expect(author.locator('#status', { hasText: /^Removed\.$/ }), 'notice').toBeInViewport({ ratio: 1 });
    await expect(remove, 'the next Remove').toBeFocused();
    await expect(author.locator('#people'), 'head count').toHaveText('People coming: 0');
    await totals(author, [0, 1, 0], '1 reply', []);
    expect(rsvps(app), 'stored replies').toEqual([{ name: 'Ben', coming: 'maybe', guests: 0 }]);

    // WHEN Ben only brings two people now, THEN the guest list follows by itself and his row keeps the focus
    await guests(ben).selectOption('+2');
    await button(ben, 'Update my reply').click();
    await expect(rows, 'guest list').toHaveText([/^Ben · maybe \+2/], { timeout: 10_000 });
    await expect(remove, 'Remove of the same reply').toBeFocused();

    // GIVEN a guest list of one full page, WHEN one more person replies, THEN Show more appears by itself
    const answered = (names) => author.evaluate(async (names) => {
        for (const name of names) {
            const entry = { list: 'rsvps', key: 'me', as: { name }, value: { name, coming: 'yes', guests: 0 } };
            await fetch('/_bp/dev/api/entry', { method: 'POST', body: JSON.stringify(entry) });
        }
    }, names);
    await answered(Array.from({ length: 49 }, (_, i) => `v${i}`));
    await author.reload();
    await expect(rows, 'one page of replies').toHaveCount(50);
    await answered(['Zoe']);
    await expect(author.locator('#people'), 'head count').toHaveText('People coming: 49 so far (more replies below)', { timeout: 10_000 });

    // WHEN the author opens the rest and Yan replies too, THEN the open list and the head count follow
    await button(author, 'Show more').click();
    await expect(author.locator('#people'), 'head count').toHaveText('People coming: 50');
    await answered(['Yan']);
    await expect(author.locator('#people'), 'head count').toHaveText('People coming: 51', { timeout: 10_000 });
    await expect(rows, 'all replies').toHaveCount(52);
});

test('what is typed or picked is never lost; two tabs follow each other', async ({ app }) => {
    // GIVEN Ada filled in the form and reloads before she sends it, THEN all of it is still there
    const page = await app.open({ width: 375 });
    const name = page.getByLabel('Your name'), saved = await late(page, 'PUT');
    await name.fill('Ada');
    await answer(page, 'Yes').check();
    await guests(page).selectOption('+3');
    await page.reload();
    expect(await filled(page), 'form not sent yet').toEqual(['Ada', 'yes', '3']);

    // WHEN she types on while it is being saved, THEN the page says that it is saved and keeps the longer name and the focus
    await button(page, 'Send reply').click();
    await name.fill('Ada Lovelace');
    saved();
    await expect(page.locator('#status'), 'notice').toHaveText('Thanks, Ada! Your reply is saved.');
    await unsaved(page);
    await expect(page.locator('input:focus'), 'name after the save').toHaveValue('Ada Lovelace');

    // WHEN she takes the longer name back, THEN the card looks saved again; WHEN she picks another answer, THEN not
    await name.fill('Ada');
    await replied(page, "Ada: You're coming with 3 guests.");
    await answer(page, 'Maybe').check();
    await unsaved(page);

    // WHEN she reloads and types before the saved reply arrives, THEN the answer and the text stay and Update keeps the saved guests
    const read = await late(page, 'GET');
    await page.reload();
    await name.fill('Ada L.');
    read();
    await unsaved(page);
    await button(page, 'Update my reply').click();
    await replied(page, 'Ada L.: You might come with 3 guests.');

    // WHEN nothing can be read after a reload, THEN no number is claimed, and one press on Send still keeps what she leaves alone
    app.expectError(/ERR_FAILED/);
    await page.route('**/_bp/state/v1/rsvps/**', (route) => route.abort());
    await page.reload();
    await expect(page.locator('.err'), 'error').toHaveText(OFFLINE);
    await expect(page.locator('.totals li, #total'), 'totals').toHaveText(['yes', 'maybe', "can't", '']);
    await page.unrouteAll();
    const again = await late(page, 'GET');
    await answer(page, 'Yes').check();
    await button(page, 'Send reply').click();
    await expect(page.locator('#status'), 'notice').toHaveText('Saving...');
    await expect(button(page, 'Send reply'), 'a second press').toBeDisabled();
    again();
    await replied(page, "Ada L.: You're coming with 3 guests.");
    expect(rsvps(app), 'stored replies').toEqual([{ name: 'Ada L.', coming: 'yes', guests: 3 }]);

    // GIVEN another answer that could not be saved here, and a name that she changed and took back
    const otherTab = await page.context().newPage();
    await otherTab.goto(page.url());
    await replied(otherTab, "Ada L.: You're coming with 3 guests.");
    await answer(page, 'Maybe').check();
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await page.context().setOffline(true);
    await button(page, 'Update my reply').click();
    await expect(page.locator('.err'), 'error').toHaveText(OFFLINE);
    await page.context().setOffline(false);
    for (const typed of ['Ada', 'Ada L.']) await name.fill(typed);

    // WHEN she changes the name in another tab, THEN it comes here beside the picked answer before it is read again, and Update saves both
    await late(page, 'GET');
    await otherTab.getByLabel('Your name').fill('Ada King');
    await button(otherTab, 'Update my reply').click();
    await expect(name, 'name from the other tab').toHaveValue('Ada King');
    await unsaved(page);
    await button(page, 'Update my reply').click();
    await replied(page, 'Ada King: You might come with 3 guests.');
    expect(rsvps(app), 'stored replies').toEqual([{ name: 'Ada King', coming: 'maybe', guests: 3 }]);

    // WHEN the answer to a save in the other tab comes only after a newer save here, THEN that tab shows the newer one
    const answered = await late(otherTab, 'PUT');
    await otherTab.getByLabel('Your name').fill('Ada Old');
    await button(otherTab, 'Update my reply').click();
    await expect.poll(() => rsvps(app)[0].name, 'saved first').toBe('Ada Old');
    await name.fill('Ada New');
    await button(page, 'Update my reply').click();
    await replied(page, 'Ada New: You might come with 3 guests.');
    answered();
    await replied(otherTab, 'Ada New: You might come with 3 guests.');
});

test('says what is missing beside the question; a copy that cannot save says so', async ({ app }) => {
    const page = await app.open({ width: 375 });
    await page.getByLabel('Your name').fill('   ');
    await button(page, 'Send reply').click();
    await expect(page.locator('#name + .err'), 'error without a name').toHaveText('Add your name first.');
    await expect(page.getByLabel('Your name'), 'name').toBeFocused();
    await page.getByLabel('Your name').fill('A'.repeat(60));
    await expect(page.locator('#name + .err'), 'error at the limit').toHaveText('This field is full: 60 characters fit.');
    await page.getByLabel('Your name').fill('Ada');
    await button(page, 'Send reply').click();
    await expect(answer(page, 'Yes'), 'first answer').toBeFocused();
    await expect(page.locator('.seg + .err'), 'error without an answer').toHaveText("Pick Yes, Maybe or Can't come first.");
    await app.shot('375-light-error');
    expect(rsvps(app), 'stored replies').toEqual([]);

    // WHEN saving fails once, THEN the page works; twice, it says when to come back; on a copy that never saves, only that
    let fails = 1;
    app.expectError(/status of 503/);
    await page.route('**/_bp/state/v1', (route) => (fails-- > 0 ? route.fulfill({ status: 503 }) : route.fallback()));
    await page.reload();
    await ready(page);
    fails = 2;
    await page.reload();
    await expect(page.locator('#note'), 'reason').toHaveText('Replies are not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await expect(page.locator('#note'), 'reason').toHaveText('This copy does not collect replies.');
    await expect(page.locator('.lead'), 'invitation').toHaveText('Music, snacks and a sunset view.', { useInnerText: true });
    await expect(page.locator('#rsvp'), 'form').toBeHidden();
});
