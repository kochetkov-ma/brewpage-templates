import { readFile } from 'node:fs/promises';
import { expect, matrix, test } from '../../tests/fixtures.js';

const csv = (...lines) => ({ name: 'trip.csv', mimeType: 'text/csv', buffer: Buffer.from(lines.join('\r\n')) });
const HEAD = 'Date,Description,Category,Amount';
const TRIP = csv(HEAD, '2026-11-20,Train ticket,Travel,12.50', '2026-11-21,"Lunch, two people",Meals,"1,009.75"');
const taxis = (...dates) => csv(HEAD, ...dates.map((date) => `${date},Taxi,,1.00`));
const pdf = (name) => ({ name, mimeType: 'application/pdf', buffer: Buffer.from(`%PDF-1.4 ${name}`) });

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const picker = (page) => page.getByLabel('Import expense CSV');
const amount = (page) => page.getByLabel('Amount (USD)');
const receiptPicker = (page) => page.getByLabel('Choose a file');
const receipts = (page) => page.locator('#rows a');
const sheets = (app) => app.entries('submissions').map((entry) => entry.value);
const stored = (app) => sheets(app).map(({ rows }) => rows.length);
const says = (page, text) => expect(page.locator('#status'), 'notice').toHaveText(text);
// Nothing can be pressed or imported until the page knows whether it can save.
const ready = (page) => expect(button(page, 'Add expense'), 'page is ready').toBeEnabled();
// What a visitor who asks for a stored receipt gets: its content, or the status of the refusal.
const pathOf = (link) => link.evaluate((a) => new URL(a.href).pathname);
const read = (page, path) => page.evaluate(async (url) => { const answer = await fetch(url); return answer.ok ? answer.text() : answer.status; }, path);
const save = async (page, answer = 'Sheet saved.') => { await button(page, 'Save sheet').click(); await says(page, answer); };
const attach = async (page, name) => { await edit(page, pdf(name)); await save(page); return pathOf(page.getByRole('link', { name })); };

async function shows(page, total, amounts, files = []) {
    await expect(page.locator('#total'), 'total').toHaveText(total);
    await expect(page.locator('#rows .money'), 'amounts').toHaveText(amounts);
    await expect(receipts(page), 'receipts').toHaveText(files);
}

// Every delete asks first: the second press counts half a second later. The page was opened with `now`.
async function remove(page, name) {
    await button(page, name).click();
    await page.clock.fastForward(500);
    await button(page, `Yes, ${name.toLowerCase()}`).click();
}

// Opens the first expense, not by its name but anywhere in its row, and gives it a receipt.
async function edit(page, receipt, cents) {
    await page.locator('#rows .money').first().click();
    if (cents) await amount(page).fill(cents);
    await receiptPicker(page).setInputFiles(receipt);
    await button(page, 'Apply changes').click();
}

// Imports the trip, corrects the ticket to 13.50, attaches its receipt and saves.
async function byTouch(page, receipt) {
    await ready(page);
    await picker(page).setInputFiles(TRIP);
    await edit(page, receipt, '13.50');
    await button(page, 'Save sheet').tap();
}

async function byKeyboard(page, receipt) {
    const press = async (...keys) => { for (const key of keys) await page.keyboard.press(key); };
    const choose = async (file) => (await Promise.all([page.waitForEvent('filechooser'), press('Space')]))[0].setFiles(file);
    // Somebody listens from the start, else a quick Space may come before the browser hands its file dialog over.
    page.on('filechooser', () => {});
    await press('Tab');
    await choose(TRIP);
    await says(page, 'Imported 2 expenses.');
    await press('Tab', 'Tab', 'Enter', 'Tab');
    await page.keyboard.type('13.50');
    // The date alone is four stops: month, day, year, calendar.
    await press('Tab', 'Tab', 'Tab', 'Tab', 'Tab', 'Tab');
    await choose(receipt);
    await press('Tab', 'Tab', 'Enter');
    await says(page, 'Changes ready to save.');
    // The focus is back on the corrected row: its receipt is not saved yet, the other row, Export and Save follow.
    await press('Tab', 'Tab', 'Tab', 'Enter');
}

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: a CSV becomes a sheet with a receipt that stays after a reload`, async ({ app }) => {
        const page = await app.open({ width, theme });
        await ready(page);
        await shows(page, '$85.25', ['$18.50', '$42.75', '$24.00']);
        await app.shot(`${width}-${theme}-start`);

        // WHEN the visitor imports a CSV, corrects an amount, attaches a receipt and saves
        const receipt = pdf('ticket.pdf');
        await act(page, receipt);

        // THEN the sheet replaces the example, also after a reload, which has nothing unsaved to bring back
        await says(page, 'Sheet saved.');
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await shows(page, '$1,023.25', ['$13.50', '$1,009.75'], ['ticket.pdf']);
        await expect(page.locator('#mode'), 'who can read it').toHaveText("Your sheet is saved. Only you and this page's author can read it.");
        await says(page, '');
        const path = await pathOf(receipts(page));
        const file = { id: path.split('/').pop(), name: 'ticket.pdf', contentType: 'application/pdf', sizeBytes: receipt.buffer.length };
        expect([await read(page, path), sheets(app)], 'stored receipt and sheet').toEqual([receipt.buffer.toString(), [{ version: 1, rows: [
            { date: '2026-11-20', description: 'Train ticket', category: 'Travel', cents: 1350, file },
            { date: '2026-11-21', description: 'Lunch, two people', category: 'Meals', cents: 100975 },
        ] }]]);
    });
}

test('a sheet is private, its receipt can be replaced; the author reads and removes sheets', async ({ app }) => {
    // GIVEN Ada and Ben saved a sheet with a receipt each, THEN he sees nothing of hers and cannot open her receipt
    const phone = { width: 375, now: Date.now() };
    const ada = await app.visitor('ada', phone);
    await byTouch(ada, pdf('first.pdf'));
    await says(ada, 'Sheet saved.');
    const first = await pathOf(receipts(ada));
    const ben = await app.visitor('ben', phone);
    await button(ben, 'Make it mine').click();
    const his = await attach(ben, 'ben.pdf');
    await shows(ben, '$85.25', ['$18.50', '$42.75', '$24.00'], ['ben.pdf']);
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    expect(await read(ben, first), 'her receipt').toBe(404);

    // WHEN Ada replaces the receipt, THEN the author sees both sheets, the last changed first, and only the new receipt is there
    const second = await attach(ada, 'second.pdf');
    const author = await app.owner({ ...phone, now: Date.now() });
    const list = author.locator('#owner-list li'), hers = list.first();
    await expect(list.locator('summary'), 'all sheets')
        .toHaveText([/^2 expenses, \$1,023\.25visitor \w{6} · just now$/, /^3 expenses, \$85\.25visitor \w{6} · just now$/]);
    await hers.locator('summary').click();
    await expect(hers.locator('p'), 'rows of her sheet')
        .toHaveText(['Train ticket2026-11-20 · Travelsecond.pdf$13.50', 'Lunch, two people2026-11-21 · Meals$1,009.75']);
    expect([await read(author, first), await read(author, second)], 'her receipts').toEqual([404, pdf('second.pdf').buffer.toString()]);
    await app.shot('375-light-author');

    // WHEN Ada replaces the receipt again and the author removes her sheet, after a slip and a lost connection, THEN it goes with the new receipt
    await app.nearlyRemoveRow(author, hers);
    expect(stored(app), 'rows per stored sheet').toEqual([2, 3]);
    const third = await attach(ada, 'third.pdf');
    await app.removeRow(author, hers);
    await expect(author.locator('#owner-status'), 'author notice').toHaveText('Removed.');
    await expect(list, 'sheets that are left').toHaveText([/^3 expenses/]);
    await expect(list.getByRole('button'), 'the next Remove').toBeFocused();
    expect([stored(app), await read(author, third)], 'rows per stored sheet, her new receipt').toEqual([[3], 404]);

    // WHEN Ada goes on with the sheet that was removed, THEN her rows stay and a second press saves them
    await picker(ada).setInputFiles(taxis('2026-11-22'));
    await save(ada, 'Your saved sheet was deleted. Your rows are still here: press Save sheet to save them again. Attach again: third.pdf (Train ticket).');
    await save(ada);

    // WHEN two tabs change it, THEN the second save is refused and offers the saved sheet
    const fourth = await attach(await app.tab(ada), 'fourth.pdf');
    await picker(ada).setInputFiles(TRIP);
    await save(ada, 'Your sheet changed in another tab. Export your draft or load the saved sheet.');
    await button(ada, 'Load saved sheet').click();
    await says(ada, 'Loaded the saved sheet.');
    await shows(ada, '$1,024.25', ['$13.50', '$1,009.75', '$1.00'], ['fourth.pdf']);

    // WHEN Ada deletes hers with a new receipt and a row not saved yet, THEN only what was saved goes
    await edit(ada, pdf('new.pdf'));
    await picker(ada).setInputFiles(taxis('2026-11-23'));
    await remove(ada, 'Delete saved sheet');
    await says(ada, 'Your saved sheet was deleted. Your rows are still here: press Save sheet to save them again.');
    expect([stored(app), await read(ada, fourth)], 'rows per stored sheet, the saved receipt').toEqual([[3], 404]);
    await save(ada);
    await shows(ada, '$1,025.25', ['$13.50', '$1,009.75', '$1.00', '$1.00'], ['new.pdf']);
    const last = await pathOf(receipts(ada));

    // WHEN both delete their sheets, THEN nothing is left, their receipts included, and nothing offers an example that is not in sight
    for (const page of [ada, ben]) {
        await remove(page, 'Delete saved sheet');
        await says(page, 'Saved sheet deleted.');
        await expect(page.locator('.toolbar button').filter({ visible: true }), 'buttons of the empty sheet').toHaveText(['Export CSV', 'Save sheet']);
    }
    expect([sheets(app), await read(ada, last), await read(ben, his)], 'stored sheets and receipts').toEqual([[], 404, 404]);

    // WHEN a new sheet of Ada arrives but no answer comes back, and the author removes it, THEN Retry says so and the receipt she chose goes up again
    const sheet = '**/submissions/me';
    let arrived = false;
    await ada.route(sheet, async (route) => {
        if (route.request().method() === 'PUT') arrived = !!await route.fetch();
        return arrived ? route.abort('connectionreset') : route.fallback();
    });
    app.expectError(/ERR_CONNECTION_RESET/);
    await byTouch(ada, pdf('fifth.pdf'));
    await says(ada, /^We could not check that your sheet was saved\. /);
    await button(author, 'Refresh').click();
    await expect(list, 'sheet that arrived').toHaveText([/^2 expenses, \$1,023\.25/]);
    await app.removeRow(author, hers);
    await expect(author.locator('#owner-status'), 'author notice').toHaveText('Removed.');
    await ada.unroute(sheet);
    await button(ada, 'Retry save').click();
    await says(ada, 'Your saved sheet was deleted. Your rows are still here: press Save sheet to save them again.');
    await save(ada);
    expect([stored(app), await read(ada, await pathOf(receipts(ada)))], 'rows per stored sheet and the receipt')
        .toEqual([[2], pdf('fifth.pdf').buffer.toString()]);

    // WHEN the author saves an own sheet in another tab and presses Remove at it in the first, THEN it stays and its row says why
    const tab = await app.tab(author);
    await button(tab, 'Make it mine').click();
    await save(tab);
    await button(author, 'Refresh').click();
    await expect(list, 'the own sheet and hers').toHaveText([/^3 expenses, \$85\.25you · just now/, /^2 expenses, \$1,023\.25visitor \w{6} · just now/]);
    await app.removeRow(author, list.first());
    await expect(list.first().locator('#owner-status'), 'reason in the row')
        .toHaveText('Your sheet changed in another tab. Export your draft or load the saved sheet.');
    expect(stored(app), 'rows per stored sheet').toEqual([2, 3]);

    // WHEN it is deleted there while the first tab holds unsaved rows, THEN Remove at its old row leaves them and the chosen receipt
    await picker(author).setInputFiles(TRIP);
    await edit(author, pdf('sixth.pdf'));
    await remove(tab, 'Delete saved sheet');
    await says(tab, 'Saved sheet deleted.');
    await app.removeRow(author, list.first());
    await says(author, 'Your saved sheet was deleted. Your rows are still here: press Save sheet to save them again.');
    await save(author);
    await shows(author, '$1,022.25', ['$12.50', '$1,009.75'], ['sixth.pdf']);
});

test('in a long sheet entries are read as people write them, a wrong one is refused where it stands', async ({ app }) => {
    // GIVEN 15 rows; a column the sheet does not know is left out
    const page = await app.open({ width: 375, now: Date.now() }), notice = page.locator('#status');
    await picker(page).setInputFiles(csv(`${HEAD},Notes`, ...Array.from({ length: 15 }, (_, i) => `2026-11-${i + 10},Expense ${i + 1},Travel,1.00,paid`)));
    await says(page, 'Imported 15 expenses.');
    const row = (n) => page.locator('#rows tr', { has: page.getByRole('button', { name: new RegExp(`^Expense ${n}(?!\\d)`) }) });

    // WHEN a row is opened, THEN its whole form is in sight; a wrong file or amount is refused where it stands
    await row(9).locator('.money').click();
    await expect(page.locator('#editor'), 'form').toBeInViewport({ ratio: 1 });
    for (const [mimeType, text, reason] of [
        ['text/plain', 'a note', 'This kind of file cannot be attached. Choose a PDF, JPEG, PNG, WebP or GIF.'],
        ['image/png', '', 'This file is empty. Choose another one.'],
    ]) {
        await receiptPicker(page).setInputFiles({ name: 'note', mimeType, buffer: Buffer.from(text) });
        await says(page, reason);
        await expect(notice, 'reason').toBeInViewport({ ratio: 1 });
    }
    for (const wrong of ['12.345', '1.234', '1,234,56']) {
        await amount(page).fill(wrong);
        await button(page, 'Apply changes').click();
        await expect(page.locator('label', { has: page.locator(':focus') }), `${wrong}: field and its error`)
            .toHaveText('Amount (USD)Write the amount like 23.40, with at most two decimals.');
    }

    // WHEN a question about this expense is left open, THEN it does not count for the next one; right amounts are read as they are meant
    await button(page, 'Remove expense').click();
    await button(page, 'Cancel').click();
    for (const [n, typed, shown] of [[1, '31,5', '$31.50'], [9, '1.234,56', '$1,234.56'], [15, '1,234.56', '$1,234.56'], [15, '-1,234', '\u2212$1,234.00']]) {
        await row(n).locator('.money').click();
        // Read at once: the question would go by itself after 4 seconds.
        expect(await page.locator('#delete-row').innerText(), 'no question yet').toBe('Remove expense');
        await amount(page).fill(typed);
        await button(page, 'Apply changes').click();
        await expect(row(n).locator('.money'), `${typed} is read as`).toHaveText(shown);
        await expect(notice, `message below expense ${n}`).toBeInViewport({ ratio: 1 });
    }

    // WHEN an expense above the screen is removed, THEN the message in its place names it, and the page scrolls back to it
    await row(4).locator('.money').click();
    await remove(page, 'Remove expense');
    await expect(page.locator('#rows tr:nth-child(4) #status'), 'notice in the place of the removed row')
        .toHaveText('\u201cExpense 4\u201d removed. Changes ready to save.');
    await expect(notice, 'notice').toBeInViewport({ ratio: 1 });
    await expect(row(5).getByRole('button'), 'the row that took its place').toBeFocused();
    await expect(page.locator('#count'), 'expenses left').toHaveText('14 expenses');
});

test('a CSV dropped while the page still loads is taken, one with a wrong row changes nothing, unsaved rows survive a reload', async ({ app }) => {
    // GIVEN a slow line: the page does not know yet whether it can save
    const page = await app.open({ width: 375 });
    const answers = await app.hold(page, '**/_bp/state/v1');
    await page.reload();
    await page.locator('#drop').drop({ files: TRIP });
    await shows(page, '$85.25', ['$18.50', '$42.75', '$24.00']);
    answers();
    await says(page, 'Imported 2 expenses.');
    await picker(page).setInputFiles(csv(HEAD, '2026-11-22,Hotel,Travel,80.00', '2026-11-23,Taxi,Travel,12.345'));
    await says(page, 'Nothing was imported. Row 3: write the amount like 23.40, with at most two decimals.');
    await shows(page, '$1,022.25', ['$12.50', '$1,009.75']);
    await app.shot('375-light-error');

    // WHEN a receipt is chosen and the next visits cannot save, THEN the page says why, keeps the rows and asks for no receipt
    await edit(page, pdf('ticket.pdf'));
    const keeps = async (why) => {
        await expect(page.locator('#mode'), 'reason').toHaveText(`${why} rows stay in this tab. Export CSV keeps them.`);
        await says(page, 'Your unsaved sheet is back.');
        await shows(page, '$1,022.25', ['$12.50', '$1,009.75']);
    };
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await keeps('Saving is not available right now. Reload the page or try again later. Until then your');
    await app.withoutPageData(page);
    await keeps('This page does not save sheets. Your');

    // WHEN one answer fails, THEN it is asked again and the page works; an expense being typed is back after a reload
    await page.unroute('**/_bp/state/v1');
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await says(page, 'Your unsaved sheet is back. Attach again: ticket.pdf (Train ticket).');
    await edit(page, pdf('ticket.pdf'));
    await button(page, 'Add expense').click();
    await page.getByLabel('Description').fill('Museum');
    await amount(page).fill('7');
    await page.evaluate(() => scrollTo(0, 0));
    await page.reload();
    await expect(receiptPicker(page), 'whole form').toBeVisible();
    await says(page, 'The expense you were typing is back. Attach again: ticket.pdf (Train ticket).');
    await expect(page.locator('#status'), 'notice').toBeInViewport({ ratio: 1 });
    await page.locator('#apply').click();
    await shows(page, '$1,029.25', ['$12.50', '$1,009.75', '$7.00']);

    // WHEN the browser blocks cookies, THEN the page opens without a word about it, and Save says what is missing
    await app.withoutCookies(page);
    await ready(page);
    await says(page, '');
    await button(page, 'Make it mine').click();
    await save(page, 'We could not check that your sheet was saved. Saving needs cookies. Allow cookies for this page, then reload.');
});

test('a failed save is repeated after a reload with the same receipt; the author removes the own sheet', async ({ app }) => {
    // WHEN the server refuses the receipt, THEN the page says why; the next press uploads it, but then the sheet cannot be saved
    const page = await app.owner({ width: 375, now: Date.now() });
    const lost = /^We could not check that your sheet was saved\. /, sheet = '**/submissions/me';
    await app.refuse(page, '**/_files', { method: 'POST', status: 413, json: { code: 'STATE_QUOTA', message: 'No room for files.' } });
    await byTouch(page, pdf('ticket.pdf'));
    await says(page, 'Sheet not saved. No room for files.');
    await app.refuse(page, sheet, { method: 'PUT', times: Infinity });
    await save(page, lost);

    // WHEN the page is reloaded and the server is back, THEN one press saves the same sheet and the same receipt
    await page.unroute(sheet);
    await page.reload();
    await button(page, 'Retry save').click();
    await says(page, 'Sheet saved.');
    await shows(page, '$1,023.25', ['$13.50', '$1,009.75'], ['ticket.pdf']);
    expect([stored(app), await read(page, await pathOf(receipts(page)))], 'rows per stored sheet and the receipt')
        .toEqual([[2], pdf('ticket.pdf').buffer.toString()]);

    // WHEN a change fails and the sheet is removed in another tab, THEN Retry keeps the rows and deletes the new receipt
    await app.refuse(page, sheet, { method: 'PUT', times: Infinity });
    const upload = page.waitForResponse((answer) => answer.url().endsWith('/_files'));
    await edit(page, pdf('new.pdf'));
    await save(page, lost);
    const { url } = await (await upload).json();
    const other = await app.tab(page);
    await remove(other, 'Delete saved sheet');
    await says(other, 'Saved sheet deleted.');
    await page.unroute(sheet);
    await button(page, 'Retry save').click();
    await says(page, 'Your saved sheet was deleted. Your rows are still here: press Save sheet to save them again. Attach again: new.pdf (Train ticket).');
    expect(await read(page, url), 'new receipt').toBe(404);
    await save(page);

    // WHEN the author removes the own sheet from the list and nothing can be read after that, THEN it goes
    await page.route(sheet, async (route) => {
        if (route.request().method() === 'DELETE') await app.refuse(page, sheet, { method: 'GET', times: Infinity });
        return route.fallback();
    });
    await app.removeRow(page, page.locator('#owner-list li').first());
    await expect(page.locator('#owner-status'), 'author notice').toHaveText('Removed.');
    expect(sheets(app), 'stored sheets').toEqual([]);
});

// Inside a frame and without file saving: this is how BrewPage shows the template.
test.describe('demo', () => {
    test.use({ demo: true });
    test('in a frame a dropped CSV with decimal commas is summed, exported and never leaves the tab', async ({ app }) => {
        const page = await app.open({ width: 375, framed: true });
        const sheet = page.frameLocator('iframe');
        await ready(sheet);
        await app.shot('375-light-framed');
        await sheet.locator('#rows .money').first().click();
        await expect(sheet.getByText(/[Rr]eceipt|Save sheet/).filter({ visible: true }), 'offers to save or to attach').toHaveCount(0);
        await button(sheet, 'Cancel').click();
        await sheet.locator('#drop').drop({ files: csv(`\uFEFF${HEAD.replaceAll(',', ';')}`,
            '2026-11-20;"Bus; ""rail""";"Travel\t=2\n""+3";1.012,50', '2026-11-21;=1+1;"x;=1+1;";-0,75') });
        await shows(sheet, '$1,011.75', ['$1,012.50', '\u2212$0.75']);
        // Text that a spreadsheet would run as a formula leaves with a quote in front, also where a spreadsheet splits at ";", a tab or a line break.
        const [download] = await Promise.all([page.waitForEvent('download'), button(sheet, 'Export CSV').click()]);
        const exported = await readFile(await download.path());
        expect([download.suggestedFilename(), exported.toString()], 'exported file').toEqual(['expenses.csv',
            `\uFEFF${HEAD}\r\n2026-11-20,"Bus; ""rail""","Travel\t'=2\n'""+3",1012.50\r\n2026-11-21,'=1+1,"x;'=1+1;",-0.75\r\n`]);

        // The import takes these quotes away again. A day above 12 settles the order in its column; what can mean two things is refused.
        for (const [file, notice] of [
            [{ ...TRIP, buffer: exported }, 'Added 2 expenses. The sheet now holds 4.'],
            [taxis('5/11/2026', '25/11/2026', '2026/11/7', '27.11.2026'), 'Added 4 expenses. The sheet now holds 8.'],
            [taxis('11/06/2026', '11/26/2026'), 'Added 2 expenses. The sheet now holds 10.'],
            [taxis('27/11/2026', '11/28/2026', '05/11/2026'), 'Nothing was imported. Row 4: 05/11/2026 can mean two days. Write dates as YYYY-MM-DD, like 2026-12-31.'],
            [csv(HEAD.replaceAll(',', ';'), '2026-11-20;Bus;;1,234'), 'Nothing was imported. Row 2: write the amount like 23.40, with at most two decimals.'],
        ]) {
            await picker(sheet).setInputFiles(file);
            await says(sheet, notice);
        }
        await expect(sheet.locator('#rows .tiny'), 'days and categories')
            .toHaveText([...['', ''].flatMap(() => ['2026-11-20 · Travel =2 "+3', '2026-11-21 · x;=1+1;']),
            '2026-11-05', '2026-11-25', '2026-11-07', '2026-11-27', '2026-11-06', '2026-11-26']);
        expect(sheets(app), 'stored sheets').toEqual([]);
    });
});
