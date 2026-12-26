import { expect, matrix, test } from '../../tests/fixtures.js';

const PHONE = { width: 375 };
const LOST = "Couldn't reach BrewPage. Check your connection and try again.";
const AWAY = 'Saving on BrewPage is not available right now. Reload the page or try again later. Until then your marks are kept in this browser.';

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, label) => page.getByRole('button', { name: label, exact: true });
const name = (page) => page.getByLabel('Your name');
const seen = (page, film) => button(page, `Seen it: ${film}`);
const rating = (page, film) => page.getByLabel(`Your rating for ${film}`);
const notice = (page, text) => expect(page.locator('#status'), 'notice').toHaveText(text);
const people = (page, text) => expect(page.locator('#people'), 'how many people').toHaveText(text);
// One entry per person: the name, then film id and rating (0 = seen, not rated).
const stored = (app) => app.entries('marks').map(({ value }) => [value.name, value.seen]);
// Every control stays disabled until the marks can be saved, so "enabled" means the page is ready.
const ready = (page) => expect(seen(page, 'Coco'), 'page is ready').toBeEnabled();
// The page asks for news every 5 seconds: moves its clock on to the next reading and waits for all of it.
const news = (page) => Promise.all([page.waitForResponse('**/marks/_stats*'), page.clock.runFor(6_000)]).then(([answer]) => answer.finished());

async function rate(page, film, points) {
    await rating(page, film).selectOption(points);
    await notice(page, `Saved: “${film}”, ${points}/10.`);
}

// Every film with a mark, from the top: title, group rating, who has seen it.
async function marked(page, films) {
    const cards = page.locator('.film:has(.chip)');
    await expect(cards.locator('.t'), 'films with marks').toHaveText(films.map(([title]) => title));
    await expect(cards.locator('.avg'), 'group ratings').toHaveText(films.map(([, group]) => group), { useInnerText: true });
    await expect(cards.locator('.who'), 'seen by').toHaveText(films.map(([, , who]) => who), { useInnerText: true });
}
const justSeen = (film, who) => [film, '– not rated', `Seen by ${who} seen`];

const byTouch = { press: (control) => control.tap(), rate: (select, points) => select.selectOption(points) };
const byKeyboard = { press: (control) => control.press('Enter'), rate: (select, points) => select.press(points) };

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: one film rated, one marked, a slip taken back, all kept after a reload`, async ({ app }) => {
        const page = await app.open({ width, theme });
        await ready(page);
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor rates Arrival and marks Spirited Away, THEN both cards say so
        await name(page).fill('Ada');
        await act.rate(rating(page, 'Arrival'), '8');
        await notice(page, 'Saved: “Arrival”, 8/10.');
        await act.press(seen(page, 'Spirited Away'));
        await marked(page, [justSeen('Spirited Away', 'Ada (you)'), ['Arrival', '8.0 1 rating', 'Seen by Ada (you) 8/10']]);
        await people(page, '1 person has marked films');
        await expect(page.locator('.fly'), '+1 over the people').toHaveCount(0);
        await app.shot(`${width}-${theme}-done`);

        // WHEN a slip takes the mark of Arrival away, THEN the next press brings it back with its rating, also after a reload
        for (const says of ['“Arrival”: your mark and rating are removed.', 'Saved: “Arrival”, 8/10.']) {
            await act.press(seen(page, 'Arrival'));
            await notice(page, says);
        }
        await page.reload();
        await marked(page, [['Arrival', '8.0 1 rating', 'Seen by Ada (you) 8/10'], justSeen('Spirited Away', 'Ada (you)')]);
        await expect(name(page), 'name').toHaveValue('Ada');
        expect(stored(app), 'stored marks').toEqual([['Ada', { f1: 0, f2: 8 }]]);
    });
}

test('two visitors rate one film, one takes everything back, the author removes the other', async ({ app }) => {
    // GIVEN Ada, who marks two films before typing a name: the page asks for it
    const ada = await app.visitor('ada', PHONE), ben = await app.visitor('ben', PHONE);
    for (const film of ['Amélie', 'Coco']) await seen(ada, film).click();
    await expect(ada.locator('#name-box .err'), 'error under the name').toHaveText('Add your name first, then your mark is saved.');
    await app.shot('375-light-error', ada);

    // WHEN she types it and goes on with a slow press on a third film, THEN all three are marked
    await ada.keyboard.type('Ada');
    await seen(ada, 'Arrival').click({ delay: 300 });
    await notice(ada, "Saved: you've seen “Arrival”.");
    expect(stored(app), 'stored marks').toEqual([['Ada', { f2: 0, f6: 0, f8: 0 }]]);

    // WHEN Ben reloads before he marked a film, THEN he need not type his name again, and markup in it is plain text
    await name(ben).fill('<b>Ben</b>');
    await ben.reload();
    await notice(ben, 'Now mark a film to save your name.');
    await Promise.all([rate(ada, 'Arrival', '8'), rate(ben, 'Arrival', '5')]);
    await ben.reload();
    await marked(ben, [['Arrival', '6.5 2 ratings', 'Seen by <b>Ben</b> (you) 5/10 Ada 8/10'], justSeen('Amélie', 'Ada'), justSeen('Coco', 'Ada')]);
    await people(ben, '2 people have marked films');
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();

    // WHEN he looks for something new to see, THEN Arrival is not among the films, the newest come first
    for (const label of ['Not seen by me', 'By year']) await button(ben, label).click();
    await expect(ben.locator('.film:visible .t'), 'films not seen').toHaveText(
        ['Parasite', 'Paddington 2', 'Coco', 'Mad Max: Fury Road', 'The Grand Budapest Hotel', 'Spirited Away', 'Amélie']);

    // WHEN the author opens the page, THEN every person is listed, the oldest first
    const author = await app.owner({ ...PHONE, now: Date.now() }), rows = author.locator('#owner-list li');
    const row = (who, count) => new RegExp(`^${who}visitor \\w{6} · ${count} marked, 1 rated · just nowRemove$`);
    await expect(rows, 'everybody').toHaveText([row('Ada', '3 films'), row('<b>Ben</b>', '1 film')]);
    await app.shot('375-light-author');

    // WHEN Ben takes everything back, THEN nothing of his is left, and the author's page follows by itself
    for (const label of ['Remove my name and marks', 'Yes, remove them']) await button(ben, label).click();
    await notice(ben, 'Your name and marks are removed from this page.');
    await expect(name(ben), 'name').toHaveValue('');
    await Promise.all([author.waitForResponse('**/marks/_stats*'), author.clock.fastForward(7_000)]);
    await expect(rows, 'everybody').toHaveText([/^Ada/]);
    await marked(author, [['Arrival', '8.0 1 rating', 'Seen by Ada 8/10'], justSeen('Amélie', 'Ada'), justSeen('Coco', 'Ada')]);

    // WHEN the author rates a film too, removes Ada's row, after a slip and a lost connection, and then the own one, THEN exactly these marks go
    await name(author).fill('Cy');
    await rate(author, 'Coco', '9');
    await expect(rows.locator('b'), 'everybody').toHaveText(['Ada', 'Cy']); // The list follows; a row that has just moved takes no press.
    await app.nearlyRemoveRow(author, rows.first());
    await app.removeRow(author, rows.first());
    await expect(rows.locator('b'), 'people left').toHaveText(['Cy']);
    await marked(author, [['Coco', '9.0 1 rating', 'Seen by Cy (you) 9/10']]);
    expect(stored(app), 'stored marks').toEqual([['Cy', { f8: 9 }]]);

    // WHEN Ben's entry holds values no page writes, THEN the films keep the true mark and the author can tell the row
    const junk = '{"name":["Ben"],"seen":{"__proto__":9,"<b>f1</b>":9,"f2":"9","f3":[9],"f8":99}}';
    await ben.evaluate(async (entry) => (await bp.state()).col('marks').set('me', JSON.parse(entry)), junk);
    await author.reload();
    await expect(rows, 'everybody').toHaveText([/^Cyyou · 1 film marked, 1 rated · just nowRemove$/, /^Someonevisitor \w{6} · 0 films marked, 0 rated/]);
    await marked(author, [['Coco', '9.0 1 rating', 'Seen by Cy (you) 9/10']]);
    await app.removeRow(author, rows.first());
    await expect(author.locator('#owner-status'), 'answer to Remove').toHaveText('Removed.');
    await marked(author, []);

    // WHEN three ratings stand and two more people rate, THEN what floats is the step between the numbers shown, nothing over one that stays
    const store = (page, points) => page.evaluate(async (n) => (await bp.state()).col('marks').set('me', { name: 'Guest', seen: { f2: n } }), points);
    await Promise.all([store(ada, 8), store(ben, 9), store(author, 8)]);
    for (const [who, points, before, after, floats] of [['dan', '10', '8.3 3 ratings', '8.8 4 ratings', ['+1', '+0.5']], ['eve', '9', '8.8 4 ratings', '8.8 5 ratings', ['+1']]]) {
        const page = await app.visitor(who, PHONE), group = page.locator('.film', { hasText: 'Arrival' }).locator('.avg');
        await expect(group, 'group rating before').toHaveText(before, { useInnerText: true });
        await page.addStyleTag({ content: '.fly { animation-play-state: paused !important; }' }); // The marks stay to be read.
        await name(page).fill(who);
        await rate(page, 'Arrival', points);
        await expect(group, 'group rating after').toHaveText(after, { useInnerText: true });
        await expect.poll(() => page.locator('.fly').evaluateAll((marks) => marks.map((mark) => mark.dataset.t)), 'marks over people and rating').toEqual(floats);
    }
});

test('no mark and no name is lost: a lost answer, two tabs, a copy that cannot save, an outage', async ({ app }) => {
    // WHEN a save arrives and only its answer is lost, THEN the mark goes back and the card says why; a reload shows it
    const page = await app.open(PHONE), note = page.locator('#note');
    await name(page).fill('Ada');
    await app.lose(page, '**/marks/me', { method: 'PUT', times: 2 });
    await seen(page, 'Coco').click();
    await expect(page.locator('.film', { hasText: 'Coco' }).locator('.err'), 'error under the film').toHaveText(LOST);
    await marked(page, []);
    await page.reload();
    await marked(page, [justSeen('Coco', 'Ada (you)')]);

    // WHEN she corrects her name in a second tab that still loads, with a film added since, THEN a reload here does not bring the old one back
    const tab = await app.tab(page), marksArrive = await app.hold(tab, '**/marks?*');
    await app.edited(tab, 'films', (films) => films.replace(/\]$/, ',{"id":"f9","title":"Past Lives"}]'));
    await name(tab).fill('Ada Marsh');
    await name(tab).press('Enter');
    marksArrive();
    await notice(tab, 'Saved: your name is Ada Marsh.');
    await page.reload();
    await marked(page, [justSeen('Coco', 'Ada Marsh (you)')]);

    // WHEN she rates the new film there, and marks one more while a slow save of the old page is on its way, THEN everything is stored
    await rate(tab, 'Past Lives', '10');
    const saveArrives = await app.hold(page, '**/marks/me', { method: 'PUT' });
    await Promise.all([page.waitForRequest((request) => request.method() === 'PUT'), rating(page, 'Arrival').selectOption('8')]);
    await seen(tab, 'Amélie').click();
    await notice(tab, 'Saving...');
    saveArrives();
    await notice(tab, "Saved: you've seen “Amélie”.");
    expect(stored(app), 'stored marks').toEqual([['Ada Marsh', { f2: 8, f6: 0, f8: 0, f9: 10 }]]);

    // WHEN the page cannot save and is open in two tabs, THEN it says so and a mark in one adds to the marks of the other
    for (const copy of [page, tab]) await app.withoutPageData(copy);
    await expect(note, 'no saving at all').toHaveText('Your marks stay in this browser only.');
    await rating(page, 'Arrival').selectOption('9');
    await marked(tab, [['Arrival', '9.0 1 rating', 'Seen by You 9/10']]);
    await seen(tab, 'Parasite').click();

    // WHEN saving fails for longer, THEN the page says when to come back; WHEN it fails once, THEN what was kept here is saved
    await page.unroute('**/_bp/state/v1');
    for (const [times, text] of [[2, AWAY], [1, '']]) {
        await app.refuse(page, '**/_bp/state/v1', { times });
        await page.reload();
        await expect(note, `note after ${times} refusals`).toHaveText(text);
    }
    await notice(page, 'Saved: the marks kept in this browser.');
    expect(stored(app), 'stored marks').toEqual([['Ada Marsh', { f2: 9, f5: 0, f6: 0, f8: 0, f9: 10 }]]);

    // WHEN Ben's page opens but cannot read the marks, THEN the next reading brings them and takes the error away
    const ben = await app.visitor('ben', { ...PHONE, now: Date.now() }), error = ben.locator('#films-list + .err');
    const failure = 'Saving is not available on this page right now.', others = ['Parasite', 'Amélie', 'Coco'].map((film) => justSeen(film, 'Ada Marsh'));
    await ready(ben);
    await app.refuse(ben, '**/marks?*');
    await ben.reload();
    await expect(error, 'error below the films').toHaveText(failure);
    await news(ben);
    await marked(ben, [['Arrival', '9.0 1 rating', 'Seen by Ada Marsh 9/10'], ...others]);
    await expect(error, 'error below the films').toBeHidden();

    // WHEN his own marks cannot be read, THEN he can mark nothing, and the reason stays while he types a name and reads later marks
    await app.refuse(ben, '**/marks/me');
    await ben.reload();
    await expect(error, 'error below the films').toHaveText(`${failure} Reload the page to try again.`);
    await name(ben).fill('Ben');
    await rate(page, 'Arrival', '10');
    await news(ben);
    await marked(ben, [['Arrival', '10.0 1 rating', 'Seen by Ada Marsh 10/10'], ...others]);
    await expect(error, 'error below the films').toBeVisible();
    await expect(seen(ben, 'Coco'), 'his mark').toBeDisabled();

    // WHEN Cy presses two films without a name, types it in a second tab and rates one there, THEN the first tab marks the other by itself
    const cy = await app.visitor('cy', { ...PHONE, now: Date.now() });
    for (const film of ['Parasite', 'Coco']) await seen(cy, film).click();
    const second = await app.tab(cy);
    await name(second).fill('Cy');
    await rate(second, 'Coco', '7');
    await news(cy);
    await expect(name(cy), 'name from the second tab').toHaveValue('Cy');
    await notice(cy, 'Saved: your name is Cy.');
    expect(stored(app).at(-1), 'stored marks').toEqual(['Cy', { f5: 0, f8: 7 }]);

    // WHEN a film just rated in the second tab is pressed in the first, which has not heard of it, THEN the rating stays until it is taken away there
    await app.hold(cy, '**/marks/_stats*');
    await rate(second, 'Amélie', '9');
    await seen(cy, 'Amélie').click();
    await notice(cy, "Saved: you've seen “Amélie”.");
    expect(stored(app).at(-1), 'stored marks').toEqual(['Cy', { f5: 0, f6: 9, f8: 7 }]);
    await rating(cy, 'Amélie').selectOption('–');
    await notice(cy, 'Saved: “Amélie”, seen without a rating.');
    expect(stored(app).at(-1), 'stored marks').toEqual(['Cy', { f5: 0, f6: 0, f8: 7 }]);
});

test('a film list with mistakes in it shows each good film once, one that cannot be read says so', async ({ app }) => {
    // GIVEN a list whose author repeated an id, left out a title and an id, and typed markup
    const page = await app.open(PHONE), titles = page.locator('.film .t');
    const films = '[{"id":"f1","title":"<b>Heat</b>"},{"id":"f1","title":"Alien"},{"id":"f2","title":" "},{"title":"Up"},{"id":"f3","title":"Her"}]';
    await app.edited(page, 'films', () => films);
    await expect(titles, 'films').toHaveText(['<b>Heat</b>', 'Her']);
    await name(page).fill('Ada');
    await rate(page, '<b>Heat</b>', '7');
    await marked(page, [['<b>Heat</b>', '7.0 1 rating', 'Seen by Ada (you) 7/10']]);
    // WHEN the last bracket is missing, THEN the page says that it could not read the films
    await app.edited(page, 'films', (text) => text.slice(0, -1));
    await expect(page.getByText('The film list on this page could not be read.'), 'note').toBeVisible();
    await expect(titles, 'films').toHaveCount(0);
});

test('a browser that blocks its storage: the page says how long marks last and still takes them, or what saving needs', async ({ app }) => {
    const page = await app.open(PHONE);
    await app.withoutStorage(page);
    await expect(page.locator('#note'), 'note').toHaveText('Your marks are not saved here: they last until you reload.');
    await seen(page, 'Coco').click();
    await marked(page, [justSeen('Coco', 'You')]);
    await notice(page, '');

    // WHEN the page could save and only the browser's block is in the way, THEN it says so and takes the mark back
    const blocked = await app.open(PHONE);
    await app.withoutCookies(blocked);
    await name(blocked).fill('Ada');
    await seen(blocked, 'Coco').click();
    await expect(blocked.locator('.film', { hasText: 'Coco' }).locator('.err'), 'error under the film').toHaveText('Saving needs cookies. Allow cookies for this page, then reload.');
    await marked(blocked, []);
});

test.describe('with the settings of demo.json', () => {
    test.use({ demo: true });
    test('works inside a frame, a visitor sees only their own marks', async ({ app }) => {
        // WHEN Ada rates a film, presses it, types her name and presses it again, THEN it is marked once, with her rating
        const ada = (await app.open({ ...PHONE, framed: true })).frameLocator('iframe');
        await ready(ada);
        await app.shot('375-light-framed');
        await rating(ada, 'Coco').selectOption('9');
        await seen(ada, 'Coco').click();
        await name(ada).pressSequentially('Ada');
        await seen(ada, 'Coco').click();
        await marked(ada, [['Coco', '9.0 1 rating', 'Seen by Ada (you) 9/10']]);
        await notice(ada, 'Saved: “Coco”, 9/10.');

        // THEN Ben reads that somebody marked films and that he sees only his own; WHEN the only mark goes, THEN nobody is counted
        const ben = await app.visitor('ben');
        await people(ben, '1 person has marked films The films show just your own marks.');
        await marked(ben, []);
        await expect(ben.locator('#hint'), 'who sees a mark').toHaveText('Your name and marks are saved with this page.');
        await seen(ada, 'Coco').click();
        await people(ada, 'No marks yet');
    });
});
