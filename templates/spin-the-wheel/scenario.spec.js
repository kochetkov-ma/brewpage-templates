import { expect, matrix, test } from '../../tests/fixtures.js';

const TONIGHT = ['Board game', 'Film night', 'Long walk', 'Cook together', 'Call a friend', 'Bake bread', 'Puzzle', 'Early night'];
const DISHES = Array.from({ length: 41 }, (_, i) => `Dish ${i + 1}`);
const AWAY = 'Saving on BrewPage is not available right now. Reload the page or try again later. Until then your wheel is kept in this browser.';
const UNREAD = "Your saved wheel couldn't be loaded: The server is busy. You can spin this one, but nothing is saved until you reload the page.";
// Reduced motion: the wheel shows its pick at once instead of turning for four seconds.
const CALM = { width: 375, reducedMotion: true };

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const lines = (page) => page.getByLabel('Options, one per line');
const options = (page, texts) => expect(page.locator('#opts li'), 'options').toHaveText(texts);
const notice = (page, text) => expect(page.locator('#status'), 'notice').toHaveText(text);
const reason = (page, text) => expect(page.locator('.err'), 'reason').toHaveText(text);
const wheels = (app) => app.entries('wheels').map((entry) => entry.value);
// Title, options, number of spins and of last picks of every stored wheel.
const stored = (app) => wheels(app).map(({ t, o, n, last }) => [t, o, n, last.length]);
// Spin stays disabled until the saved wheel is read, so "enabled" means the page is ready.
const ready = (page) => expect(button(page, 'Spin'), 'page is ready').toBeEnabled();

// The option whose slice is drawn under the tip of the pointer.
const atPointer = (page) => page.locator('#pointer').evaluate((pointer) => {
    pointer.scrollIntoView({ block: 'center' });
    const { left, top, height } = pointer.getBoundingClientRect();
    const slice = document.elementsFromPoint(left - 4, top + height / 2).map((element) => element.closest('.slice')).find(Boolean);
    return document.querySelectorAll('#opts li')[slice.dataset.i].firstChild.textContent;
});

// Chance decides, so a pick is checked against the options left and against the wheel itself.
async function picked(page, left) {
    await expect(page.locator('#pick-k'), 'pick card').toHaveText('The wheel picked');
    const pick = await page.locator('#pick-t').innerText();
    expect(left, 'options the wheel can pick').toContain(pick);
    expect(await atPointer(page), 'option at the pointer').toBe(pick);
    await expect(page.locator('#last li').first(), 'newest of the last picks').toContainText(pick);
    return pick;
}

async function edit(page, title, names) {
    await button(page, 'Edit options').click();
    await page.getByLabel('Title').fill(title);
    await lines(page).fill(names.join('\n'));
    await button(page, 'Save options').click();
}

// The second tap ends the grey press mark on the button.
const byTouch = (page) => button(page, 'Spin').tap().then(() => page.getByRole('heading', { level: 1 }).tap());
const byKeyboard = (page) => button(page, 'Spin').press('Enter');

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: the wheel turns, picks what it shows and keeps the pick`, async ({ app }) => {
        const page = await app.open({ width, theme, now: '2026-03-02T10:00:00Z' });
        await ready(page);
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor spins, THEN the wheel turns and takes no second press until it stands still
        await act(page);
        await expect(page.locator('#pick-k'), 'pick card').toHaveText('Turning');
        await expect(button(page, 'Spin'), 'Spin').toBeDisabled();
        await page.clock.runFor(5_000);

        // THEN the option at the pointer is the pick, and it is still among the last picks after a reload
        const pick = await picked(page, TONIGHT);
        await app.shot(`${width}-${theme}-done`);
        await expect.poll(() => stored(app), 'stored wheel').toEqual([['What do we do tonight?', TONIGHT, 1, 1]]);
        await page.reload();
        await expect(page.locator('#last li'), 'last picks').toHaveText([`${pick}10:00 AM`]);
        await expect(page.locator('#spins'), 'spins').toHaveText('1 spin');
    });
}

test('own options are never lost, each one taken off is not picked again until everything is put back', async ({ app }) => {
    // WHEN the options are too few or too many, THEN the page says so and saves nothing; typed lines survive a reload, no quick set replaces them
    const page = await app.open({ ...CALM, now: Date.now() }), note = page.locator('#note');
    await edit(page, 'Lunch', ['Pizza']);
    await reason(page, 'Add at least two options, one per line.');
    await app.shot('375-light-error');
    await lines(page).fill(DISHES.join('\n'));
    await button(page, 'Save options').click();
    await reason(page, 'A wheel holds 40 options at most. You have 41.');
    await page.reload();
    await expect(lines(page), 'typed lines').toHaveValue(DISHES.join('\n'));
    await expect(button(page, 'Yes or no'), 'quick set').toBeDisabled();
    expect(stored(app), 'stored wheels').toEqual([]);

    // WHEN three names are saved, with an empty line and loose spaces, while the server is busy, THEN they are still there to save again
    await lines(page).fill('Ana\n\n  Ben   Lee \nMia');
    await app.refuse(page, '**/wheels/me', { method: 'PUT' });
    await button(page, 'Save options').click();
    await reason(page, 'Not saved: Saving is not available on this page right now. The wheel still works.');
    await page.reload();
    await expect(lines(page), 'typed lines').toHaveValue('Ana\nBen Lee\nMia');
    await button(page, 'Save options').click();
    await notice(page, 'Saved: 3 options.');
    await expect(page.locator('.wheel'), 'new wheel').toBeInViewport({ ratio: 1 });

    // WHEN every pick is taken off by a double press, THEN each name comes exactly once and nothing else is pressed
    let left = ['Ana', 'Ben Lee', 'Mia'];
    for (const count of ['2 of 3', '1 of 3', '0 of 3']) {
        await button(page, 'Spin').click();
        const pick = await picked(page, left);
        left = left.filter((name) => name !== pick);
        await button(page, 'Take it off the wheel').dblclick();
        await expect(page.locator('#cnt'), 'options on the wheel').toHaveText(count);
    }
    await page.clock.runFor(500);
    await button(page, 'Put everything back').click();
    await expect(page.locator('#cnt'), 'options on the wheel').toHaveText('3');
    await expect.poll(() => wheels(app).map(({ t, o, off, n }) => [t, o, off, n]), 'stored wheel').toEqual([['Lunch', ['Ana', 'Ben Lee', 'Mia'], [], 3]]);

    // WHEN the saved wheel cannot be read, THEN the page says that this one is not saved, and no other line promises it
    await app.refuse(page, '**/wheels/me', { json: { message: 'The server is busy.' } });
    await page.reload();
    await expect(page.locator('#note, #keep, #privacy').filter({ visible: true }), 'lines about saving').toHaveText([UNREAD]);

    // WHEN the page is a copy that cannot save, THEN the wheel stays in this browser
    await app.withoutPageData(page);
    await expect(note, 'no saving at all').toHaveText('Your wheel stays in this browser only.');
    await edit(page, 'Who starts?', ['Ana', 'Mia']);
    await button(page, 'Spin').click();
    await picked(page, ['Ana', 'Mia']);

    // WHEN saving fails for longer, THEN the page says when to come back; WHEN it fails once, THEN that wheel is saved, its spins on top
    await page.unroute('**/_bp/state/v1');
    for (const [times, text] of [[2, AWAY], [1, '']]) {
        await app.refuse(page, '**/_bp/state/v1', { times });
        await page.reload();
        await expect(note, `note after ${times} refusals`).toHaveText(text);
        await options(page, ['Ana', 'Mia']);
    }
    await notice(page, 'Saved: the wheel kept in this browser.');
    expect(stored(app), 'stored wheel').toEqual([['Who starts?', ['Ana', 'Mia'], 4, 4]]);

    // WHEN title, options and last picks are as many and as long as the page takes, THEN all of it is saved and there after a reload
    const title = '€'.repeat(60), full = DISHES.slice(1).map((dish) => dish.padEnd(40, '€'));
    const saveArrives = await app.hold(page, '**/wheels/me', { method: 'PUT' });
    await edit(page, title, full);
    for (let i = 0; i < 10; i += 1) await page.getByRole('button', { name: /^Spin/ }).click();
    saveArrives();
    await expect.poll(() => stored(app), 'stored wheel').toEqual([[title, full, 14, 10]]);
    await page.reload();
    await options(page, full);
});

// The page draws random bytes from the browser: from now on it gets these, the last one again and again.
const chance = (page, bytes) => page.evaluate((next) => {
    crypto.getRandomValues = (array) => array.fill(next.length > 1 ? next.shift() : next[0]);
}, bytes);

test('chance alone decides, and every option gets the same share of it', async ({ app }) => {
    // GIVEN the quick set of ten numbers
    const page = await app.open(CALM);
    for (const name of ['Edit options', '1 to 10', 'Save options']) await button(page, name).click();
    // WHEN a random byte comes up, THEN its option is picked; the last six of the 256 would favour 1 to 6, so another one is drawn
    for (const [bytes, pick] of [[[0], '1'], [[9], '10'], [[10], '1'], [[16], '7'], [[249], '10'], [[250, 4], '5'], [[255, 252, 8], '9']]) {
        await chance(page, bytes);
        await page.getByRole('button', { name: /^Spin/ }).click();
        await picked(page, [pick]);
    }
});

test('a wheel that cannot be read is an empty one to fill; a long option is named, one there twice is two options', async ({ app }) => {
    // GIVEN a page whose author lost the last bracket of the wheel
    const page = await app.open(CALM);
    await app.edited(page, 'wheel', (wheel) => wheel.slice(0, -1));
    await expect(page.locator('#pick-t'), 'pick card').toHaveText('Add at least two options.');
    await expect(page.getByRole('heading', { level: 1 }), 'title').toHaveText('Spin the wheel');
    await expect(button(page, 'Spin'), 'Spin').toBeDisabled();
    // WHEN an option is longer than 40 characters, THEN the page names it
    await edit(page, 'Dinner', ['Soup', 'Pizza with everything we find in the fridge']);
    await reason(page, '“Pizza with everything we…” is over 40 characters. Make it shorter.');
    // WHEN Pizza is there twice and one is taken off, THEN the other stays on, also after the next edit
    await lines(page).fill('Pizza\nSoup\nPizza');
    await button(page, 'Save options').click();
    await chance(page, [0]);
    await button(page, 'Spin').click();
    await picked(page, ['Pizza']);
    await button(page, 'Take it off the wheel').click();
    await options(page, ['Pizza, off the wheel', 'Soup', 'Pizza']);
    await edit(page, 'Dinner', ['Rice', 'Pizza', 'Soup', 'Pizza']);
    await options(page, ['Rice', 'Pizza, off the wheel', 'Soup', 'Pizza']);
});

test('a browser that blocks its storage: the page says how long the wheel lasts, or what saving needs, and still turns it', async ({ app }) => {
    const page = await app.open(CALM);
    await app.withoutStorage(page);
    const about = page.locator('#note, #keep, #privacy').filter({ visible: true });
    await expect(about, 'lines about saving').toHaveText(['Your wheel is not saved here: it lasts until you reload.']);
    await edit(page, 'Who starts?', ['Ana', 'Mia']);
    await notice(page, 'On the wheel: 2 options.');
    await button(page, 'Spin').click();
    await picked(page, ['Ana', 'Mia']);

    // WHEN the page could save and only the browser's block is in the way, THEN it says so
    const blocked = await app.open(CALM);
    await app.withoutCookies(blocked);
    await edit(blocked, 'Who starts?', ['Ana', 'Mia']);
    await reason(blocked, 'Not saved: Saving needs cookies. Allow cookies for this page, then reload. The wheel still works.');
    await button(blocked, 'Spin').click();
    await picked(blocked, ['Ana', 'Mia']);
});

test('every visitor has a wheel of their own, the author sees only how much it is used', async ({ app }) => {
    // GIVEN Ada, who spins in one tab while a slow save of two names in another is on its way: both are kept
    const tab = await app.visitor('ada', CALM), ada = await app.tab(tab), namesArrive = await app.hold(ada, '**/wheels/me', { method: 'PUT' });
    await Promise.all([ada.waitForRequest((request) => request.method() === 'PUT'), edit(ada, 'Who starts?', ['Ana', 'Mia'])]);
    await button(tab, 'Spin').click();
    await picked(tab, TONIGHT);
    namesArrive();
    await expect.poll(() => stored(app), 'stored wheel').toEqual([['Who starts?', ['Ana', 'Mia'], 1, 1]]);

    // WHEN the answer to a spin is lost and she then changes only the title, THEN every spin counts once and the names of the other tab stay
    await app.lose(tab, '**/wheels/me', { method: 'PUT', times: 2 });
    await button(tab, 'Spin again').click();
    await reason(tab, "Not saved: Couldn't reach BrewPage. Check your connection and try again. The wheel still works.");
    await button(tab, 'Edit options').click();
    await tab.getByLabel('Title').fill('Who cooks?');
    await button(tab, 'Save options').click();
    await notice(tab, 'Saved: the title.');
    await expect(tab.locator('.err'), 'reason').toHaveCount(0);
    expect(stored(app), 'stored wheel').toEqual([['Who cooks?', ['Ana', 'Mia'], 2, 2]]);

    // WHEN each tab adds a name, THEN both stay; WHEN one takes Mia off the wheel, the other deletes Ana and the first adds one more, THEN all of it holds
    await tab.reload();
    await edit(ada, 'Who cooks?', ['Ana', 'Mia', 'Tom']);
    await notice(ada, 'Saved: 3 options.');
    await edit(tab, 'Who cooks?', ['Ana', 'Mia', 'Zoe']);
    await expect.poll(() => stored(app), 'stored wheel').toEqual([['Who cooks?', ['Ana', 'Mia', 'Zoe', 'Tom'], 2, 2]]);
    await chance(tab, [1]);
    await button(tab, 'Spin').click();
    await picked(tab, ['Mia']);
    await button(tab, 'Take it off the wheel').click();
    await expect.poll(() => wheels(app).map(({ o, off }) => off.map((i) => o[i])), 'stored options off the wheel').toEqual([['Mia']]);
    await edit(ada, 'Who cooks?', ['Mia', 'Tom']);
    await expect.poll(() => stored(app), 'stored wheel').toEqual([['Who cooks?', ['Mia', 'Tom', 'Zoe'], 3, 3]]);
    await edit(tab, 'Who cooks?', ['Ana', 'Mia', 'Zoe', 'Kim']);
    await expect.poll(() => stored(app), 'stored wheel').toEqual([['Who cooks?', ['Mia', 'Zoe', 'Kim', 'Tom'], 3, 3]]);
    await tab.reload();
    await options(tab, ['Mia, off the wheel', 'Zoe', 'Kim', 'Tom']);

    // WHEN one tab puts everything back and the other, where Mia is still off, adds a name, THEN Mia stays on the wheel
    await ada.reload();
    await button(tab, 'Put everything back').click();
    await expect.poll(() => wheels(app).map(({ off }) => off), 'stored options off the wheel').toEqual([[]]);
    await edit(ada, 'Who cooks?', ['Mia', 'Zoe', 'Kim', 'Tom', 'Eve']);
    await expect.poll(() => wheels(app).map(({ o, off }) => [o, off]), 'stored wheel').toEqual([[['Mia', 'Zoe', 'Kim', 'Tom', 'Eve'], []]]);

    // WHEN Ben opens the page, THEN he gets the author's wheel, nothing of hers and nothing of the author's view
    const ben = await app.visitor('ben', CALM);
    await options(ben, TONIGHT);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN the author opens the page, THEN her wheel is listed in numbers, without her names; Ben's joins by itself
    const author = await app.owner({ ...CALM, now: Date.now() }), rows = author.locator('#owner-list li');
    await expect(rows, 'wheels in use').toHaveText([/^Visitor \w{6}5 options · 3 spins · just nowRemove$/]);
    await app.shot('375-light-author');
    await button(ben, 'Spin').click();
    await expect.poll(() => stored(app).length, 'stored wheels').toBe(2);
    await author.clock.fastForward(7_000);
    await expect(rows, 'wheels in use').toHaveText([/^Visitor \w{6}8 options · 1 spin/, /^Visitor \w{6}5 options · 3 spins/]);

    // WHEN the author removes her wheel, after a slip and a lost connection, THEN exactly that one goes and she starts again from the author's
    await app.nearlyRemoveRow(author, rows.last());
    await app.removeRow(author, rows.last());
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await expect(rows.getByRole('button'), 'the next Remove').toBeFocused();
    await ada.reload();
    await options(ada, TONIGHT);

    // WHEN the author removes the own wheel while a spin of it is still being saved, THEN that save does not bring it back
    await button(author, 'Spin').click();
    await expect(rows, 'wheels in use').toHaveText([/^You8 options · 1 spin/, /^Visitor/]);
    const spinArrives = await app.hold(author, '**/wheels/me', { method: 'GET' });
    const spinSaved = author.waitForResponse((response) => response.request().method() === 'PUT');
    await button(author, 'Spin again').click();
    await app.removeRow(author, rows.first());
    spinArrives();
    await spinSaved;
    await expect(rows, 'wheels in use').toHaveText([/^Visitor \w{6}8 options · 1 spin/]);
    expect(stored(app), 'stored wheels').toEqual([['What do we do tonight?', TONIGHT, 1, 1]]);
});

for (const [meanwhile, titles] of [['nothing else is saved', []], ['another tab saves a title each time', ['Who starts?', 'Who cooks?']]]) {
    test(`a spin that was saved but got no answer counts once, ${meanwhile}`, async ({ app }) => {
        // GIVEN two open tabs of one visitor
        const tab = await app.visitor('ada', CALM), other = await app.tab(tab);
        await Promise.all([ready(tab), ready(other)]);
        const spinUnanswered = async (name, title) => {
            // The page asks twice before it gives up; an older reason may still stand there, so the requests are counted.
            let left = 2;
            await app.lose(tab, '**/wheels/me', { method: 'PUT', times: left });
            await Promise.all([tab.waitForEvent('requestfailed', () => (left -= 1) === 0), button(tab, name).click()]);
            await reason(tab, "Not saved: Couldn't reach BrewPage. Check your connection and try again. The wheel still works.");
            if (!title) return;
            await edit(other, title, TONIGHT);
            await notice(other, 'Saved: the title.');
        };
        const saved = async (title, count) => {
            const picks = await tab.locator('#last li').evaluateAll((rows) => rows.map((row) => row.firstChild.textContent));
            await expect.poll(() => wheels(app).map(({ t, off, n, last }) => [t, off.length, n, last.map(({ x }) => x)]), 'stored wheel')
                .toEqual([[title, 1, count, picks]]);
            expect(picks.length, 'last picks').toBe(count);
        };

        // WHEN the answer to a spin is lost and the next change is saved, THEN there is one spin, one pick and the title of the other tab
        await spinUnanswered('Spin', titles[0]);
        await button(tab, 'Take it off the wheel').click();
        await saved(titles[0] ?? 'What do we do tonight?', 1);

        // WHEN two answers in a row are lost, THEN every spin still counts once, also after a reload
        await spinUnanswered('Spin', titles[1]);
        await spinUnanswered('Spin again', titles[0]);
        await button(tab, 'Spin again').click();
        await saved(titles[0] ?? 'What do we do tonight?', 4);
        await tab.reload();
        await expect(tab.locator('#spins'), 'spins').toHaveText('4 spins');
        await expect(tab.locator('#last li'), 'last picks').toHaveCount(4);
    });
}

test('works inside a frame on another page', async ({ app }) => {
    const wheel = (await app.open({ ...CALM, framed: true })).frameLocator('iframe');
    await ready(wheel);
    await app.shot('375-light-framed');
    await button(wheel, 'Spin').click();
    const pick = await picked(wheel, TONIGHT);
    await expect.poll(() => wheels(app).map(({ last }) => last.map(({ x }) => x)), 'stored picks').toEqual([[pick]]);
});
