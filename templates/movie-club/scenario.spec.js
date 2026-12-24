import { expect, matrix, test } from '../../tests/fixtures.js';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, label) => page.getByRole('button', { name: label, exact: true });
const name = (page) => page.getByLabel('Your name');
const seen = (page, film) => button(page, `Seen it: ${film}`);
const rating = (page, film) => page.getByLabel(`Your rating for ${film}`);
const forget = async (page) => { for (const label of ['Remove my name and marks', 'Yes, remove them']) await button(page, label).click(); };
const notice = (page, text) => expect(page.locator('#status'), 'notice').toHaveText(text);
const mark = async (page, film) => { await seen(page, film).click(); await notice(page, `Saved: you've seen “${film}”.`); };
const rate = async (page, film, points) => { await rating(page, film).selectOption(points); await notice(page, `Saved: “${film}”, ${points}/10.`); };
const people = (page, text) => expect(page.locator('#people'), 'how many people').toHaveText(text);
const busy = (page, path, times) => page.route(path, (route) => (times-- > 0 ? route.fulfill({ status: 503 }) : route.fallback()));
// One entry per person: the name, then film id and rating (0 = seen, not rated).
const stored = (app) => app.entries('marks').map(({ value }) => [value.name, value.seen]);
// Every control stays disabled until the marks can be saved, so "enabled" means the page is ready.
const ready = (page) => expect(seen(page, 'Coco'), 'page is ready').toBeEnabled();

// Every film with a mark, from the top: title, group rating, who has seen it.
async function marked(page, films) {
    const cards = page.locator('.film:has(.chip)');
    await expect(cards.locator('.t'), 'films with marks').toHaveText(films.map(([title]) => title));
    await expect(cards.locator('.avg'), 'group ratings').toHaveText(films.map(([, group]) => group), { useInnerText: true });
    await expect(cards.locator('.who'), 'seen by').toHaveText(films.map(([, , who]) => who), { useInnerText: true });
}
const justSeen = (film, who) => [film, '– not rated', `Seen by ${who} seen`];

// Runs the clock of a page until it has asked for the totals once.
const news = (page) => Promise.all([page.waitForResponse('**/marks/_stats*'), page.clock.runFor(6000)]);

// Holds back what a page reads of the marks, its save or its removal, until the returned function runs.
async function holdBack(page, method = 'GET') {
    const { promise, resolve } = Promise.withResolvers();
    await page.route(method === 'GET' ? '**/marks?*' : '**/marks/*', async (route) => { if (route.request().method() === method) await promise; await route.fallback(); });
    return resolve;
}

const byTouch = { press: (control) => control.tap(), rate: (select, points) => select.selectOption(points) };
const byKeyboard = { press: (control) => control.press('Enter'), rate: (select, points) => select.press(points) };

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: rate a film, mark another, change both, all kept after a reload`, async ({ app }) => {
        const page = await app.open({ width, theme });
        await ready(page);
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor rates Arrival and marks Spirited Away beside it, THEN both are marked and the pressed button stays in its place
        await name(page).fill('Ada');
        await act.rate(rating(page, 'Arrival'), '8');
        await notice(page, 'Saved: “Arrival”, 8/10.');
        const place = await seen(page, 'Spirited Away').boundingBox();
        await act.press(seen(page, 'Spirited Away'));
        await notice(page, "Saved: you've seen “Spirited Away”.");
        await marked(page, [justSeen('Spirited Away', 'Ada (you)'), ['Arrival', '8.0 1 rating', 'Seen by Ada (you) 8/10']]);
        expect(await seen(page, 'Spirited Away').boundingBox(), 'place of the pressed button').toEqual(place);
        await people(page, '1 person has marked films');
        await expect(page.locator('.fly'), '+1 over the people').toHaveCount(0);
        await expect(button(page, 'By rating'), 'hint of "By rating"').toHaveAccessibleDescription('The ratings changed: press to sort again');
        await app.shot(`${width}-${theme}-done`);

        // WHEN they think again about both and a slip takes Arrival's mark away, THEN one press brings its rating back, all is there after a reload
        await act.rate(rating(page, 'Arrival'), '9');
        await act.press(seen(page, 'Spirited Away'));
        await notice(page, '“Spirited Away”: your mark is removed.');
        for (const answer of ['“Arrival”: your mark and rating are removed.', 'Saved: “Arrival”, 9/10.']) {
            await act.press(seen(page, 'Arrival'));
            await notice(page, answer);
        }
        await page.reload();
        await marked(page, [['Arrival', '9.0 1 rating', 'Seen by Ada (you) 9/10']]);
        await expect(name(page), 'name').toHaveValue('Ada');
        expect(stored(app), 'stored marks').toEqual([['Ada', { f2: 9 }]]);

        // WHEN they look for something new to see, THEN Arrival is not among the films
        await act.press(button(page, 'Not seen by me'));
        await act.press(button(page, 'By year'));
        await expect(page.locator('.film:visible .t'), 'films not seen, the newest first').toHaveText(
            ['Parasite', 'Paddington 2', 'Coco', 'Mad Max: Fury Road', 'The Grand Budapest Hotel', 'Spirited Away', 'Amélie']);
    });
}

test('two visitors rate one film at the same moment, one takes everything back, the author removes the other', async ({ app }) => {
    // GIVEN Ada, who marked a film before typing a name
    const phone = { width: 375, theme: 'light' };
    const ada = await app.visitor('ada', phone), ben = await app.visitor('ben', phone);
    await seen(ada, 'Amélie').click();
    await expect(ada.locator('#name-box .err'), 'error under the name').toHaveText('Add your name first, then your mark is saved.');
    await app.shot('375-light-error', ada);

    // WHEN she types it, the field has the focus already, and goes on with a slow press on a film below, THEN both are marked
    await ada.keyboard.type('Aba');
    await seen(ada, 'Coco').click({ delay: 300 });
    await notice(ada, "Saved: you've seen “Coco”.");
    expect(stored(app), 'stored marks').toEqual([['Aba', { f6: 0, f8: 0 }]]);

    // WHEN she corrects the name while the page still loads, THEN no rating is claimed yet and the name is saved once the page is ready
    const marks = await holdBack(ada);
    await ada.reload();
    await name(ada).fill('Ada');
    await name(ada).press('Enter');
    await expect(ada.locator('.avg').first(), 'a rating not read yet').toHaveText('–');
    marks();
    await notice(ada, 'Saved: your name is Ada.');

    // WHEN Ben, whose name looks like markup, reloads before he marked a film, THEN he need not type it again
    await name(ben).fill('<b>Ben</b>');
    await ben.reload();
    await notice(ben, 'Now mark a film to save your name.');
    await expect(name(ben), 'name').toHaveValue('<b>Ben</b>');

    // WHEN both rate Arrival at once, each save leaves when both are on their way, THEN both ratings count for both
    const sent = [ada, ben].map((page) => page.waitForRequest((request) => request.method() === 'PUT'));
    for (const page of [ada, ben]) await page.route('**/marks/*', async (route) => { if (route.request().method() === 'PUT') await Promise.all(sent); await route.fallback(); });
    await Promise.all([rating(ada, 'Arrival').selectOption('8'), rating(ben, 'Arrival').selectOption('5')]);
    await notice(ada, 'Saved: “Arrival”, 8/10.');
    await notice(ben, 'Saved: “Arrival”, 5/10.');
    await Promise.all([ada.reload(), ben.reload()]);
    await marked(ben, [['Arrival', '6.5 2 ratings', 'Seen by <b>Ben</b> (you) 5/10 Ada 8/10'], justSeen('Amélie', 'Ada'), justSeen('Coco', 'Ada')]);
    await people(ben, '2 people have marked films');
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN the author opens the page, THEN every person is listed, the oldest first
    const author = await app.owner({ ...phone, now: Date.now() });
    const rows = author.locator('#owner-list li'), top = rows.first().getByRole('button'), answer = author.locator('#owner-status');
    const row = (who, films) => new RegExp(`^${who}visitor \\w{6} · ${films} marked, 1 rated · just nowRemove$`);
    await expect(author.getByText('Only you', { exact: true }), 'author view').toBeVisible();
    await expect(rows, 'everybody').toHaveText([row('Ada', '3 films'), row('<b>Ben</b>', '1 film')]);
    await app.shot('375-light-author');

    // WHEN Ben presses Enter twice on his Remove, THEN nothing goes; WHEN he takes all back and rates meanwhile, THEN nothing of his is left, the page stays where it is
    await button(ben, 'Remove my name and marks').press('Enter');
    await ben.keyboard.press('Enter');
    await expect(button(ben, 'Yes, remove them'), 'question').toBeHidden();
    const removal = await holdBack(ben, 'DELETE');
    await forget(ben);
    await rating(ben, 'Coco').selectOption('7');
    await notice(ben, 'Removing...');
    removal();
    await notice(ben, 'Your name and marks are removed from this page.');
    await marked(ben, [['Arrival', '8.0 1 rating', 'Seen by Ada 8/10'], justSeen('Amélie', 'Ada'), justSeen('Coco', 'Ada')]);
    await expect(name(ben), 'name').toHaveValue('');
    await expect(seen(ben, 'Coco'), 'the film above the pressed button').toBeFocused();
    expect(stored(app), 'stored marks').toEqual([['Ada', { f2: 8, f6: 0, f8: 0 }]]);

    // WHEN the author marks a film too, before typing the longest name that fits, THEN the film comes back into view and his row joins the list by itself
    const cy = 'Cy'.padEnd(40, 'y');
    await seen(author, 'Coco').click();
    await name(author).fill(cy);
    await name(author).press('Enter');
    await expect(seen(author, 'Coco'), 'the film that waited for the name').toBeInViewport({ ratio: 1 });
    await notice(author, "Saved: you've seen “Coco”.");
    await news(author);
    await expect(rows.locator('b'), 'everybody').toHaveText(['Ada', cy]);

    // WHEN he presses Remove twice, quickly, THEN it only asks; WHEN a press follows half a second later, THEN exactly that row goes, the cards and the focus follow
    for (const [left, focused] of [[[cy], top], [[], answer]]) {
        await author.clock.runFor(500);
        await top.dblclick();
        await expect(top, 'question').toHaveText('Sure?');
        await author.clock.runFor(500);
        await top.click();
        await expect(rows.locator('b'), 'people left').toHaveText(left);
        await expect(focused, 'the next Remove, or the answer').toBeFocused();
        await expect(answer, 'answer to Remove').toHaveText('Removed.');
        await marked(author, left.map((who) => justSeen('Coco', `${who} (you)`)));
        expect(stored(app).map(([who]) => who), 'people with marks').toEqual(left);
    }
});

test('a page left open does not undo what the same person marked elsewhere', async ({ app }) => {
    // GIVEN Ada's page on the laptop, whose clock stands still so that it never hears of news
    const laptop = await app.visitor('ada', { now: 0 });
    await ready(laptop);
    await laptop.clock.pauseAt(3_600_000);
    await name(laptop).fill('Ada');
    await rate(laptop, 'Arrival', '8');

    // WHEN the author adds a film, and on her phone Ada rates it and corrects Arrival
    const phone = await app.visitor('ada', { width: 375 });
    const longer = (page) => page.replace('\n]</script>', ',\n{"id":"f9","title":"Past Lives"}\n]</script>');
    await phone.route(phone.url(), async (route) => route.fulfill({ contentType: 'text/html', body: longer(await (await route.fetch()).text()) }));
    await phone.reload();
    await rating(phone, 'Past Lives').selectOption('10');
    await rate(phone, 'Arrival', '6');

    // THEN a mark on the old page adds to that, even to the film the old page does not know
    await mark(laptop, 'Coco');
    await marked(laptop, [['Arrival', '6.0 1 rating', 'Seen by Ada (you) 6/10'], justSeen('Coco', 'Ada (you)')]);
    expect(stored(app), 'stored marks').toEqual([['Ada', { f2: 6, f8: 0, f9: 10 }]]);

    // WHEN she rates again on the phone and the laptop fails to read the marks once, THEN the next news show them, without a reload
    await news(laptop);
    await rate(phone, 'Arrival', '7');
    app.expectError(/status of 503/);
    await busy(laptop, '**/marks?*', 1);
    const failed = laptop.waitForResponse((response) => response.status() === 503);
    await news(laptop);
    await failed;
    await news(laptop);
    await marked(laptop, [['Arrival', '7.0 1 rating', 'Seen by Ada (you) 7/10'], justSeen('Coco', 'Ada (you)')]);

    // WHEN she takes her marks back, THEN every film counts as not seen again, on the open page too
    await button(phone, 'Not seen by me').click();
    await forget(phone);
    await expect(phone.locator('.film:visible'), 'films not seen').toHaveCount(9);
    await news(laptop);
    await marked(laptop, []);
});

test('no mark and no name is lost: a lost answer, two tabs, a copy that cannot save, an outage', async ({ app }) => {
    // WHEN a save arrives and only its answer is lost, THEN the mark goes back and the card says why
    const page = await app.open({ width: 375 });
    await name(page).fill('Ada');
    await page.route('**/marks/me', async (route) => { if (route.request().method() !== 'PUT') return route.fallback(); await route.fetch(); await route.abort('connectionreset'); });
    app.expectError(/ERR_CONNECTION_RESET/);
    await seen(page, 'Coco').click();
    await expect(page.locator('.film', { hasText: 'Coco' }).locator('.err'), 'error under the film').toHaveText("Couldn't reach BrewPage. Check your connection and try again.");
    await marked(page, []);

    // WHEN she reloads and corrects her name in a second tab, THEN another reload of the first does not bring the old name back
    await page.unroute('**/marks/me');
    await page.reload();
    await ready(page);
    const tab = await page.context().newPage(), slow = await holdBack(page, 'PUT');
    await tab.goto(page.url());
    await name(tab).fill('Ada Marsh');
    await name(tab).press('Enter');
    await notice(tab, 'Saved: your name is Ada Marsh.');
    await page.reload();

    // WHEN she marks a film there while a slow save of the first tab is on its way, THEN both marks are stored
    await Promise.all([page.waitForRequest((request) => request.method() === 'PUT'), rating(page, 'Arrival').selectOption('8')]);
    await seen(tab, 'Amélie').click();
    await marked(tab, [justSeen('Amélie', 'Ada Marsh (you)'), justSeen('Coco', 'Ada Marsh (you)')]);
    slow();
    await expect.poll(() => stored(app), 'stored marks').toEqual([['Ada Marsh', { f2: 8, f6: 0, f8: 0 }]]);

    // WHEN the page cannot save and is open in two tabs, THEN it says so and a mark in one adds to the marks of the other
    await app.withoutPageData(page);
    await app.withoutPageData(tab);
    await expect(page.locator('#note'), 'note').toHaveText('Your marks stay in this browser only.');
    await rating(page, 'Arrival').selectOption('9');
    await marked(tab, [['Arrival', '9.0 1 rating', 'Seen by You 9/10']]);
    await seen(tab, 'Parasite').click();

    // WHEN saving fails for a moment, THEN the page says that too; WHEN it is back, THEN what was kept here is saved
    app.expectError(/status of 503/);
    for (const [times, note] of [[2, 'Saving on BrewPage is not available right now. Reload the page or try again later. Until then your marks are kept in this browser.'], [1, '']]) {
        await page.unroute('**/_bp/state/v1');
        await busy(page, '**/_bp/state/v1', times);
        await page.reload();
        await expect(page.locator('#note'), 'note').toHaveText(note);
    }
    await notice(page, 'Saved: the marks kept in this browser.');
    expect(stored(app), 'stored marks').toEqual([['Ada Marsh', { f2: 9, f5: 0, f6: 0, f8: 0 }]]);
});

test.describe('with the settings of demo.json', () => {
    test.use({ demo: true });
    test('works inside a frame, one press before the name and one after it mark once, a visitor sees only their own marks', async ({ app }) => {
        const ada = (await app.open({ width: 375, framed: true })).frameLocator('iframe');
        await ready(ada);
        await app.shot('375-light-framed');
        await seen(ada, 'Coco').click();
        await name(ada).pressSequentially('Ada');
        await mark(ada, 'Coco');
        await marked(ada, [justSeen('Coco', 'Ada (you)')]);
        const ben = await app.visitor('ben');
        await marked(ben, []);
        await people(ben, '1 person has marked films The films show just your own marks.');
        await expect(ben.locator('#hint'), 'who sees a mark').toHaveText('Your name and marks are saved with this page.');
        await expect(ben.locator('.avg').first(), 'stub of a film').toHaveText('–not rated by you');

        // WHEN the only mark is taken back, THEN nobody is counted
        await seen(ada, 'Coco').click();
        await people(ada, 'No marks yet');
        expect(stored(app), 'stored marks').toEqual([]);
    });
});
