import { covered, expect, matrix, test } from '../../tests/fixtures.js';

const PHONE = { width: 375 };
const OWN = '**/_bp/state/v1/rsvps/me';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const answer = (page, name) => page.getByLabel(name, { exact: true });
const yourName = (page) => page.getByLabel('Your name');
const guests = (page) => page.getByLabel('People with you');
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

async function reply(page, coming, save = 'Send reply') {
    await answer(page, coming).check();
    await button(page, save).click();
}

// One line under the button says whether the form holds what is saved.
const line = (page, says) => expect(page.locator('#done, #hint, #unsaved').filter({ visible: true }), 'line under the button').toHaveText(says);
const unsaved = (page) => line(page, 'Your change is not saved yet: press Update my reply.');
async function replied(page, says) {
    await line(page, `${says} Change it above.`);
    await expect(button(page, 'Update my reply'), 'can be changed').toBeEnabled();
}

const byTouch = async (page) => {
    await yourName(page).fill('Ada');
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

        // WHEN the visitor says yes and brings two people
        await act(page);

        // THEN the page confirms the reply and counts it, also after a reload with the form still filled in
        await expect(page.locator('#status'), 'notice').toHaveText('Thanks, Ada! Your reply is saved.');
        await replied(page, "Ada: You're coming with 2 guests.");
        await expect(button(page, 'Update my reply'), 'the pressed button').toBeFocused();
        await totals(page, [1, 0, 0], '1 reply', ['yes']);
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await replied(page, "Ada: You're coming with 2 guests.");
        await totals(page, [1, 0, 0], '1 reply', ['yes']);
        expect(await filled(page), 'form').toEqual(['Ada', 'yes', '2']);
        expect(rsvps(app), 'stored replies').toEqual([{ name: 'Ada', coming: 'yes', guests: 2 }]);
    });
}

test('two visitors reply, one changes the answer; the author counts heads and removes a reply', async ({ app }) => {
    // GIVEN an author without replies, and Ada, who comes and brings one person
    const author = await app.owner({ ...PHONE, now: Date.now() }), rows = author.locator('#owner-list li'), people = author.locator('#people');
    await expect(author.locator('#owner-status'), 'empty list').toHaveText('No replies yet.');
    const ada = await app.visitor('ada', PHONE);
    await yourName(ada).fill('Ada');
    await guests(ada).selectOption('+1');
    await reply(ada, 'Yes');
    await replied(ada, "Ada: You're coming with 1 guest.");

    // WHEN Ben opens the page inside a frame, THEN he sees that somebody comes, but not who
    const ben = (await app.visitor('ben', { ...PHONE, framed: true })).frameLocator('iframe');
    await ready(ben);
    await totals(ben, [1, 0, 0], '1 reply', []);
    await app.shot('375-light-framed');
    await expect(ben.getByText('Ada'), "Ada's name").toHaveCount(0);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN he can't come, THEN nobody comes with him, whatever he picked before; WHEN he changes to maybe, THEN his one reply moves
    await yourName(ben).fill('Ben');
    await guests(ben).selectOption('+3');
    await reply(ben, "Can't come");
    await replied(ben, "Ben: You can't come this time.");
    await expect(guests(ben), 'guests of somebody who stays at home').toBeDisabled();
    await totals(ben, [1, 0, 1], '2 replies', ["can't"]);
    await reply(ben, 'Maybe', 'Update my reply');
    await replied(ben, 'Ben: You might come.');
    await totals(ben, [1, 1, 0], '2 replies', ['maybe']);
    const maybe = { name: 'Ben', coming: 'maybe', guests: 0 };
    expect(rsvps(app), 'stored replies').toEqual([{ name: 'Ada', coming: 'yes', guests: 1 }, maybe]);

    // THEN the author's open page follows by itself: the guest list names everybody and counts who surely comes
    await author.clock.fastForward(7_000);
    await expect(rows, 'guest list').toHaveText([/^Ada · coming \+1visitor \w{6} · .+Remove$/, /^Ben · maybevisitor \w{6} · .+Remove$/]);
    await expect(people, 'head count').toHaveText('People coming: 2');
    await app.shot('375-light-author', author);

    // WHEN the author removes Ada's reply, after a slip and a lost connection, THEN exactly that one goes and nobody is counted for her
    await app.nearlyRemoveRow(author, rows.first());
    await app.removeRow(author, rows.first());
    await expect(author.locator('#status', { hasText: /^Removed\.$/ }), 'notice').toBeInViewport({ ratio: 1 });
    await expect(rows, 'replies left').toHaveText([/^Ben · maybe/]);
    await expect(people, 'head count').toHaveText('People coming: 0');
    await totals(author, [0, 1, 0], '1 reply', []);
    expect(rsvps(app), 'stored replies').toEqual([maybe]);

    // WHEN Ben only brings two people now, THEN the guest list follows and the focus stays on his Remove
    await guests(ben).selectOption('+2');
    await button(ben, 'Update my reply').click();
    await replied(ben, 'Ben: You might come with 2 guests.');
    await author.clock.fastForward(7_000);
    await expect(rows, 'guest list').toHaveText([/^Ben · maybe \+2/]);
    await expect(rows.getByRole('button'), 'Remove of the same reply').toBeFocused();

    // WHEN 50 more people reply, THEN the head count says that it is not all until the author opens the rest
    await author.evaluate(async () => {
        for (let i = 1; i <= 50; i++) {
            const entry = { list: 'rsvps', key: 'me', as: { name: `v${i}` }, value: { name: `v${i}`, coming: 'yes', guests: 0 } };
            await fetch('/_bp/dev/api/entry', { method: 'POST', body: JSON.stringify(entry) });
        }
    });
    await author.clock.fastForward(7_000);
    await expect(people, 'head count').toHaveText('People coming: 49 so far (more replies below)');
    await button(author, 'Show more').click();
    await expect(people, 'head count').toHaveText('People coming: 50');
});

test('what is typed or picked is never lost; two tabs follow each other', async ({ app }) => {
    // WHEN the server refuses, THEN the page says why, and the form is still filled in, also after a reload
    const page = await app.open(PHONE), error = page.locator('.err'), name = yourName(page);
    await name.fill('Ada');
    await guests(page).selectOption('+3');
    await app.refuse(page, OWN, { method: 'PUT', json: { message: 'The server is busy.' } });
    await reply(page, 'Yes');
    await expect(error, 'error under the button').toHaveText('The server is busy.');
    await page.reload();
    await ready(page);
    expect(await filled(page), 'form not sent yet').toEqual(['Ada', 'yes', '3']);

    // WHEN she types on while it is being saved, THEN the longer name and the focus stay and nobody calls it saved
    const answered = await app.hold(page, OWN, { method: 'PUT', times: 1, answer: true });
    await button(page, 'Send reply').click();
    await name.fill('Ada Lovelace');
    answered();
    await unsaved(page);
    await expect(page.locator('input:focus'), 'name after the save').toHaveValue('Ada Lovelace');

    // WHEN she takes the longer name back, THEN the page calls it saved again
    await name.fill('Ada');
    await replied(page, "Ada: You're coming with 3 guests.");

    // WHEN nothing can be read after a reload, THEN no number is claimed, and Send still keeps the name and the guests she leaves alone
    const all = '**/_bp/state/v1/rsvps/**';
    await app.refuse(page, all, { times: Infinity, json: { message: 'The server is busy.' } });
    await page.reload();
    await expect(error, 'error under the button').toHaveText('The server is busy.');
    await expect(page.locator('.totals li, #total'), 'totals').toHaveText(['yes', 'maybe', "can't", '']);
    await page.unroute(all);
    await reply(page, 'Maybe');
    await replied(page, 'Ada: You might come with 3 guests.');
    expect(rsvps(app), 'stored replies').toEqual([{ name: 'Ada', coming: 'maybe', guests: 3 }]);

    // WHEN she picks an answer here and changes the name in another tab, THEN the name comes here beside the picked answer, and Update saves both
    const other = await app.tab(page);
    await replied(other, 'Ada: You might come with 3 guests.');
    await answer(page, 'Yes').check();
    await yourName(other).fill('Ada King');
    await button(other, 'Update my reply').click();
    await expect(name, 'name from the other tab').toHaveValue('Ada King');
    await unsaved(page);
    await button(page, 'Update my reply').click();
    await replied(page, "Ada King: You're coming with 3 guests.");
    expect(rsvps(app), 'stored replies').toEqual([{ name: 'Ada King', coming: 'yes', guests: 3 }]);

    // WHEN the answer to a save in the other tab comes only after a newer save here, THEN that tab shows the newer one
    const older = await app.hold(other, OWN, { method: 'PUT', times: 1, answer: true });
    await yourName(other).fill('Ada Old');
    await button(other, 'Update my reply').click();
    await expect.poll(() => rsvps(app)[0].name, 'saved first').toBe('Ada Old');
    await name.fill('Ada New');
    await button(page, 'Update my reply').click();
    await replied(page, "Ada New: You're coming with 3 guests.");
    older();
    await replied(other, "Ada New: You're coming with 3 guests.");
});

test('says what is missing beside the question; a copy that cannot save says so', async ({ app }) => {
    // WHEN the name or the answer is missing, THEN the page asks for it and goes there
    const page = await app.open(PHONE), error = page.locator('.err'), note = page.locator('#note');
    await yourName(page).fill('   ');
    await button(page, 'Send reply').click();
    await expect(error, 'error without a name').toHaveText('Add your name first.');
    await expect(yourName(page), 'name').toBeFocused();
    await yourName(page).fill('Ada');
    await button(page, 'Send reply').click();
    await expect(error, 'error without an answer').toHaveText("Pick Yes, Maybe or Can't come first.");
    await expect(answer(page, 'Yes'), 'first answer').toBeFocused();
    await app.shot('375-light-error');
    expect(rsvps(app), 'stored replies').toEqual([]);

    // WHEN saving fails once, THEN the page works; for longer, it says when to come back; on a copy that never saves, only that
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await ready(page);
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await expect(note, 'short failure').toHaveText('Replies are not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await expect(note, 'no saving at all').toHaveText('This copy does not collect replies.');
    await expect(page.locator('.lead'), 'invitation').toHaveText('Music, snacks and a sunset view.', { useInnerText: true });
    await expect(page.locator('#rsvp, #totals-box, #privacy').filter({ visible: true }), 'form, totals and words about saving').toHaveCount(0);
});

for (const width of [860, 1280]) {
    test(`${width} px: the notice of a refused form covers no question`, async ({ app }) => {
        const page = await app.open({ width, reducedMotion: true });
        await ready(page);
        await yourName(page).fill('   ');
        await reply(page, 'Yes');
        await expect(page.locator('#status.show'), 'notice').toHaveText('Add your name first.');
        expect(await covered(page, 'legend, label'), 'covered questions').toEqual([]);
    });
}
