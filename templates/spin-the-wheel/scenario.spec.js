import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const options = (page) => page.locator('#opts li');
const wheels = (app) => app.entries('wheels').map((entry) => entry.value);
const busy = (page, path, method, times) => page.route(path, (route) => (route.request().method() === method && times-- > 0 ? route.fulfill({ status: 503 }) : route.fallback()));
// Spin stays disabled until the saved wheel is read, so "enabled" means the page is ready.
const ready = (page) => expect(button(page, 'Spin'), 'page is ready').toBeEnabled();

const TONIGHT = ['Board game', 'Film night', 'Long walk', 'Cook together', 'Call a friend', 'Bake bread', 'Puzzle', 'Early night'];
// Reduced motion: the wheel shows its pick at once instead of turning for four seconds.
const calm = { width: 375, theme: 'light', reducedMotion: true };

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

async function type(page, title, lines) {
    await button(page, 'Edit options').click();
    await page.getByLabel('Title').fill(title);
    await page.getByLabel('Options, one per line').fill(lines.join('\n'));
    await button(page, 'Save options').click();
}

// A save reads the stored wheel (GET), then writes it (PUT): this step waits until the returned function runs.
async function hold(page, method) {
    const { promise, resolve } = Promise.withResolvers();
    await page.route('**/wheels/me', async (route) => { if (route.request().method() === method) await promise; await route.fallback(); });
    return resolve;
}

// Remove pressed twice, quickly, only asks; a press counts half a second after the last one, or after the rows moved.
async function removeRow(page, row) {
    await page.clock.fastForward(500);
    await row.getByRole('button').dblclick();
    await expect(row.getByRole('button'), 'question').toHaveAccessibleName(/^Sure\? Remove (your wheel|the wheel of Visitor \w{6})$/);
    await page.clock.fastForward(500);
    await row.getByRole('button').click();
}

const twice = (control) => control.dblclick();
const held = async (control) => { await control.focus(); for (const act of ['down', 'down', 'down', 'up']) await control.page().keyboard[act]('Enter'); };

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
        await page.clock.runFor(5000);

        // THEN the option at the pointer is the pick, and it is still among the last picks after a reload
        const pick = await picked(page, TONIGHT);
        await app.shot(`${width}-${theme}-done`);
        await expect.poll(() => wheels(app), 'stored wheel').toEqual([{ v: 1, own: 0, t: 'What do we do tonight?', o: TONIGHT, off: [], last: [{ x: pick, at: expect.any(Number) }], n: 1 }]);
        await page.reload();
        await expect(page.locator('#last li'), 'last picks').toHaveText([`${pick}10:00 AM`]);
        await expect(page.locator('#spins'), 'spins').toHaveText('1 spin');
    });
}

test('own options: refused if they make no wheel, never lost by a failed save or an outage, each one taken off is not picked again until everything is put back', async ({ app }) => {
    // WHEN a visitor saves the options as they are, THEN nothing is saved; WHEN they are too few or too many, THEN the page says so and cuts none
    const page = await app.open({ ...calm, now: Date.now() }), title = page.getByLabel('Title'), lines = page.getByLabel('Options, one per line');
    await button(page, 'Edit options').click();
    await button(page, 'Save options').click();
    await expect(page.locator('#status'), 'notice').toHaveText('Nothing changed.');
    await type(page, 'Lunch', ['Pizza']);
    await expect(page.locator('.err'), 'one option').toHaveText('Add at least two options, one per line.');
    await app.shot('375-light-error');
    const dishes = Array.from({ length: 41 }, (_, i) => `Dish ${i + 1}`).join('\n');
    await lines.fill(dishes);
    await button(page, 'Save options').click();
    await expect(page.locator('.err'), '41 options').toHaveText('A wheel holds 40 options at most. You have 41.');
    expect(wheels(app), 'stored wheels').toEqual([]);

    // WHEN the page is reloaded, THEN the typed lines are still there and no quick set replaces them until they are deleted
    await page.reload();
    await expect(lines, 'typed lines').toHaveValue(dishes);
    await expect(button(page, 'Yes or no'), 'quick set').toBeDisabled();
    await lines.fill('');
    await button(page, 'Yes or no').click();
    await expect(lines, 'quick set').toHaveValue('Yes\nNo');
    await expect(title, 'typed title').toHaveValue('Lunch');

    // WHEN three names are saved, with an empty line and loose spaces, and the server is busy, THEN they are back after a reload; WHEN they are saved again, THEN the new wheel is in view
    await lines.fill('Ana\n\n  Ben   Lee \nMia');
    app.expectError(/status of 503/);
    await busy(page, '**/wheels/me', 'PUT', 1);
    await button(page, 'Save options').click();
    await expect(page.locator('.err'), 'reason').toHaveText('Not saved: Saving is not available on this page right now. The wheel still works.');
    await page.reload();
    await expect(lines, 'typed lines').toHaveValue('Ana\nBen Lee\nMia');
    await button(page, 'Save options').click();
    await expect(page.locator('#status'), 'notice').toHaveText('Saved: 3 options.');
    await expect(page.locator('.wheel'), 'new wheel').toBeInViewport({ ratio: 1 });
    await expect(button(page, 'Spin'), 'Spin').toBeFocused();

    // WHEN every pick is taken off by a held Enter or a double press, THEN each name comes exactly once and nothing else is pressed
    let left = ['Ana', 'Ben Lee', 'Mia'];
    for (const [count, press] of [['2 of 3', held], ['1 of 3', twice], ['0 of 3', twice]]) {
        await button(page, 'Spin').click();
        const pick = await picked(page, left);
        left = left.filter((name) => name !== pick);
        await press(button(page, 'Take it off the wheel'));
        await expect(page.locator('#cnt'), 'options on the wheel').toHaveText(count);
    }

    // WHEN everything is put back, THEN the wheel is whole again
    await page.clock.runFor(500);
    await button(page, 'Put everything back').click();
    await expect.poll(() => wheels(app).map(({ t, o, off, n }) => [t, o, off, n]), 'stored wheel').toEqual([['Lunch', ['Ana', 'Ben Lee', 'Mia'], [], 3]]);

    // WHEN the saved wheel cannot be read, THEN the page says that this one is not saved, and no other line promises it
    await page.route('**/wheels/me', (route) => route.fulfill({ status: 503, json: { message: 'The server is busy.' } }));
    await page.reload();
    await expect(page.locator('#note, #keep, #privacy').filter({ visible: true }), 'lines about saving').toHaveText(["Your saved wheel couldn't be loaded: The server is busy. You can spin this one, but nothing is saved until you reload the page."]);

    // WHEN the page is a copy without Page data, THEN the wheel stays in this browser
    await app.withoutPageData(page);
    await expect(page.locator('#note, #privacy').filter({ visible: true }), 'lines about saving').toHaveText(['Your wheel stays in this browser only.']);
    await type(page, 'Who starts?', ['Ana', 'Mia']);
    await button(page, 'Spin').click();
    await picked(page, ['Ana', 'Mia']);

    // WHEN saving fails for a moment, THEN the page says that too and shows the same wheel; WHEN it is back, THEN that wheel is saved, its spins on top
    await page.unroute('**/wheels/me');
    for (const [times, note] of [[2, 'Saving on BrewPage is not available right now. Reload the page or try again later. Until then your wheel is kept in this browser.'], [1, '']]) {
        await page.unroute('**/_bp/state/v1');
        await busy(page, '**/_bp/state/v1', 'GET', times);
        await page.reload();
        await expect(page.locator('#note'), 'note').toHaveText(note);
        await expect(options(page), 'options').toHaveText(['Ana', 'Mia']);
    }
    await expect(page.locator('#status'), 'notice').toHaveText('Saved: the wheel kept in this browser.');
    expect(wheels(app).map(({ t, o, n, last }) => [t, o, n, last.length]), 'stored wheel').toEqual([['Who starts?', ['Ana', 'Mia'], 4, 4]]);
});

test('every visitor has a wheel of their own, the author sees only how much it is used', async ({ app }) => {
    // GIVEN Ada saved two names in one tab and spun in another before that save was through: both are kept
    const tab = await app.visitor('ada', calm), ada = await tab.context().newPage(), saveNames = await hold(ada, 'PUT');
    await ada.goto(tab.url());
    await Promise.all([ada.waitForRequest((request) => request.method() === 'PUT'), type(ada, 'Who starts?', ['Ana', 'Mia'])]);
    await button(tab, 'Spin').click();
    const pick = await picked(tab, TONIGHT);
    saveNames();
    await expect.poll(() => wheels(app).map(({ o, last }) => [...o, last[0]?.x]), 'stored wheel').toEqual([['Ana', 'Mia', pick]]);

    // WHEN the reply to a save is lost and she then changes only the title, THEN every spin counts once, the names of the other tab stay and the reason goes
    await tab.route('**/wheels/me', async (route) => { if (route.request().method() !== 'PUT') return route.fallback(); await route.fetch(); await route.abort('connectionreset'); });
    app.expectError(/ERR_CONNECTION_RESET/);
    await button(tab, 'Spin again').click();
    await expect(tab.locator('.err'), 'reason').toHaveText("Not saved: Couldn't reach BrewPage. Check your connection and try again. The wheel still works.");
    await tab.unroute('**/wheels/me');
    await button(tab, 'Edit options').click();
    await tab.getByLabel('Title').fill('Who cooks?');
    await button(tab, 'Save options').click();
    await expect(tab.locator('#status'), 'notice').toHaveText('Saved: the title.');
    expect(wheels(app).map(({ t, o, n, last }) => [t, o, n, last.length]), 'stored wheel').toEqual([['Who cooks?', ['Ana', 'Mia'], 2, 2]]);
    await expect(tab.locator('.err'), 'reason').toHaveCount(0);

    // WHEN Ben opens the page, THEN he gets the author's wheel, nothing of hers and nothing of the author's view
    const ben = await app.visitor('ben', calm);
    await expect(options(ben), 'options').toHaveText(TONIGHT);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN the author opens the page, THEN her wheel is listed in numbers, without her names
    const author = await app.owner({ ...calm, now: Date.now() });
    const rows = author.locator('#owner-list li');
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(rows, 'wheels in use').toHaveText([/^Visitor \w{6}2 options · 2 spins · just nowRemove$/]);
    await app.shot('375-light-author');

    // WHEN the author removes her wheel while an older list that still holds it is on its way, THEN it goes and does not come back
    const { promise: removed, resolve: release } = Promise.withResolvers();
    await author.route(/scope=all/, async (route) => { const response = await route.fetch(); await removed; await route.fulfill({ response }); });
    const older = author.waitForResponse(/scope=all/);
    await Promise.all([author.waitForRequest(/scope=all/), button(author, 'Spin').click()]);
    await removeRow(author, rows.first());
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    release();
    await (await older).finished();
    expect(await rows.allInnerTexts(), 'wheels after the older list').toEqual([]);

    // WHEN Ben spins, THEN the author's list follows by itself, and Ada starts again from the author's wheel
    await button(ben, 'Spin').click();
    await expect.poll(() => wheels(app).map(({ n }) => n), 'stored spins').toEqual([1, 1]);
    await author.clock.fastForward(7_000);
    await expect(rows, 'wheels in use').toHaveText([/^Visitor \w{6}8 options · 1 spin/, /^You8 options · 1 spin/]);
    await ada.reload();
    await expect(options(ada), 'options').toHaveText(TONIGHT);

    // WHEN the author removes the own wheel while a spin of it is still being saved, THEN that save does not bring it back
    const saveSpin = await hold(author, 'GET'), saved = author.waitForResponse((response) => response.request().method() === 'PUT');
    await button(author, 'Spin again').click();
    await removeRow(author, rows.last());
    saveSpin();
    await saved;
    await expect(rows.getByRole('button', { name: /^Remove the wheel of Visitor/ }), 'the next Remove').toBeFocused();
    expect(wheels(app).map(({ n }) => n), 'stored spins').toEqual([1]);
});

test('works inside a frame on another page', async ({ app }) => {
    const wheel = (await app.open({ ...calm, framed: true })).frameLocator('iframe');
    await ready(wheel);
    await app.shot('375-light-framed');
    await button(wheel, 'Spin').click();
    const pick = await picked(wheel, TONIGHT);
    await expect.poll(() => wheels(app).map(({ last }) => last.map(({ x }) => x)), 'stored picks').toEqual([[pick]]);
});
