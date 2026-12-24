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
const colours = (page) => page.locator('#split i').evaluateAll((parts) => parts.map((part) => part.className));
// Nothing can be pressed or imported until the page knows whether it can save.
const ready = (page) => expect(button(page, 'Add expense'), 'page is ready').toBeEnabled();
// What a visitor who asks for a stored receipt gets: its content, or the status of the refusal.
const pathOf = (link) => link.evaluate((a) => new URL(a.href).pathname);
const read = (page, path) => page.evaluate(async (url) => { const answer = await fetch(url); return answer.ok ? answer.text() : answer.status; }, path);
const save = async (page, answer = 'Sheet saved.') => { await button(page, 'Save sheet').click(); await says(page, answer); };
const attach = async (page, name) => { await edit(page, pdf(name)); await save(page); return pathOf(page.getByRole('link', { name })); };
const secondTab = async (page) => { const other = await page.context().newPage(); await other.goto(page.url()); return other; };

async function shows(page, total, amounts, files = []) {
    await expect(page.locator('#total'), 'total').toHaveText(total);
    await expect(page.locator('#rows .money'), 'amounts').toHaveText(amounts);
    await expect(receipts(page), 'receipts').toHaveText(files);
}

// Every delete asks first: the second press counts half a second later. The page was opened with `now`.
async function remove(page, name, question = `Yes, ${name.toLowerCase()}`) {
    await button(page, name).first().click();
    await page.clock.fastForward(500);
    await button(page, question).click();
}
const removeSheet = (page) => remove(page, 'Remove this sheet', 'Sure? Remove this sheet');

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
    const list = author.locator('#owner-list li'), hers = list.first(), top = hers.getByRole('button');
    await expect(list.locator('summary'), 'all sheets').toHaveText([/^2 expenses, \$1,023\.25visitor \w{6} · just now$/, /^3 expenses, \$85\.25visitor \w{6} · just now$/]);
    await hers.locator('summary').click();
    await expect(hers.locator('p'), 'rows of her sheet').toHaveText(['Train ticket2026-11-20 · Travelsecond.pdf$13.50', 'Lunch, two people2026-11-21 · Meals$1,009.75']);
    expect([await read(author, first), await read(author, second)], 'her receipts').toEqual([404, pdf('second.pdf').buffer.toString()]);
    await app.shot('375-light-author');

    // WHEN the author presses Remove twice, quickly, or holds Enter on it, THEN it only asks, and the question goes away again
    const held = async () => { for (let i = 0; i < 2; i++) { await author.keyboard.down('Enter'); await author.clock.fastForward(500); } };
    for (const press of [() => top.dblclick(), held]) {
        await press();
        await expect(top, 'question').toHaveText('Sure?');
        await author.clock.fastForward(4000);
        await expect(top, 'button after 4 seconds').toHaveText('Remove');
    }

    // WHEN her receipt cannot be deleted, THEN the sheet stays and its row says why
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.route('**/_files/*', (route) => route.abort('internetdisconnected'));
    await removeSheet(author);
    await expect(hers.getByText("Couldn't reach BrewPage. Check your connection and try again."), 'reason in the row').toBeInViewport({ ratio: 1 });
    expect(stored(app), 'rows per stored sheet').toEqual([2, 3]);
    await author.unroute('**/_files/*');

    // WHEN Ada replaces the receipt again and the author confirms, THEN exactly her sheet goes, with the new receipt
    const third = await attach(ada, 'third.pdf');
    await removeSheet(author);
    await expect(author.locator('#owner-status'), 'author notice').toHaveText('Removed.');
    await expect(list, 'sheets that are left').toHaveText([/^3 expenses/]);
    await expect(top, 'the next Remove').toBeFocused();
    expect([stored(app), await read(author, third)], 'rows per stored sheet, her new receipt').toEqual([[3], 404]);

    // WHEN Ada goes on with the sheet that was removed, THEN her rows stay and a second press saves them
    await picker(ada).setInputFiles(taxis('2026-11-22'));
    await save(ada, 'Your saved sheet was deleted. Your rows are still here: press Save sheet to save them again. Attach again: third.pdf (Train ticket).');
    await save(ada);

    // WHEN two tabs change it, THEN the second save is refused and offers the saved sheet
    const fourth = await attach(await secondTab(ada), 'fourth.pdf');
    await picker(ada).setInputFiles(TRIP);
    await save(ada, 'Your sheet changed in another tab. Export your draft or load the saved sheet.');
    await button(ada, 'Load saved sheet').click();
    await says(ada, 'Loaded the saved sheet.');
    await shows(ada, '$1,024.25', ['$13.50', '$1,009.75', '$1.00'], ['fourth.pdf']);

    // WHEN both delete their sheets, THEN nothing is left, their receipts included
    for (const page of [ada, ben]) {
        await remove(page, 'Delete saved sheet');
        await says(page, 'Saved sheet deleted.');
    }
    await expect(button(ben, 'Add expense'), 'next step').toBeFocused();
    expect([sheets(app), await read(ada, fourth), await read(ben, his)], 'stored sheets and receipts').toEqual([[], 404, 404]);
});

for (const width of [375, 1280]) {
    test(`${width} px: in a long sheet entries are read as people write them, the changed row and its message stay in sight`, async ({ app }) => {
        // GIVEN 15 rows of seven categories, the first one used once; a column the sheet does not know is left out
        const page = await app.open({ width, now: Date.now() });
        await ready(page);
        const kinds = ['Meals', 'Lodging', 'Events', 'Supplies', 'Parking', 'Fees'];
        await picker(page).setInputFiles(csv(`${HEAD},Notes`, ...Array.from({ length: 15 }, (_, i) => `2026-11-${i + 10},Expense ${i + 1},${i ? kinds[i % 6] : 'Travel'},1.00,paid`)));
        await says(page, 'Imported 15 expenses.');
        const row = (n) => page.locator('#rows tr', { has: page.getByRole('button', { name: new RegExp(`^Expense ${n}(?!\\d)`) }) });
        const before = await colours(page);
        expect(before.toSorted(), 'colours').toEqual(['k0', 'k1', 'k2', 'k3', 'k4', 'k5', 'k5']);

        // WHEN a row is opened, THEN its whole form is in sight, names the expense and its row is marked; a wrong file or amount is refused where it stands
        await row(9).locator('.money').click();
        await expect(page.locator('#editor'), 'form').toBeInViewport({ ratio: 1 });
        await expect(page.locator('#editor-title, #rows [aria-current] .edit'), 'open expense').toHaveText([/^Expense 9/, 'Edit \u201cExpense 9\u201d']);
        for (const [mimeType, text, reason] of [['text/plain', 'a note', 'This kind of file cannot be attached. Choose a PDF, JPEG, PNG, WebP or GIF.'], ['image/png', '', 'This file is empty. Choose another one.']]) {
            await receiptPicker(page).setInputFiles({ name: 'note', mimeType, buffer: Buffer.from(text) });
            await says(page, reason);
        }
        await expect(page.locator('#status'), 'notice').toBeInViewport({ ratio: 1 });
        for (const wrong of ['12.345', '1.234', '1,234,56']) {
            await amount(page).fill(wrong);
            await button(page, 'Apply changes').click();
            await expect(page.locator('label', { has: page.locator(':focus') }), `${wrong}: field and its error`).toHaveText('Amount (USD)Write the amount like 23.40, with at most two decimals.');
        }

        // WHEN a question about this expense is left open, THEN it does not count for the next one
        await button(page, 'Remove expense').click();
        await button(page, 'Cancel').click();
        for (const [n, typed, shown] of [[1, '31,5', '$31.50'], [9, '1.234,56', '$1,234.56'], [15, '1,234.56', '$1,234.56'], [15, '-1,234', '\u2212$1,234.00']]) {
            await row(n).locator('.money').click();
            expect(await page.locator('#delete-row').innerText(), 'no question yet').toBe('Remove expense');
            await amount(page).fill(typed);
            await button(page, 'Apply changes').click();
            await expect(row(n).locator('.money'), `${typed} is read as`).toHaveText(shown);
            await expect(row(n).getByRole('button'), `expense ${n}: focus`).toBeFocused();
            for (const part of [row(n), page.locator('#status')]) await expect(part, `expense ${n}: in sight`).toBeInViewport({ ratio: 1 });
        }

        // WHEN the only row of the first category goes, THEN the others keep their colours and a grey one gets the free one
        await row(1).locator('.money').click();
        await remove(page, 'Remove expense');
        await expect(row(2).getByRole('button'), 'the row that took its place').toBeFocused();
        const notice = page.locator('#rows tr:first-child #status');
        await expect(notice, 'notice in the place of the removed row').toHaveText('\u201cExpense 1\u201d removed. Changes ready to save.');
        await expect(notice, 'notice').toBeInViewport({ ratio: 1 });
        expect(await colours(page), 'colours that are left').toEqual(before.slice(1).with(before.slice(1).indexOf('k5'), before[0]));
    });
}

test('a CSV dropped while the page still loads is taken, one with a wrong row changes nothing, unsaved rows survive a reload', async ({ app }) => {
    // GIVEN a slow line: the page does not know yet whether it can save
    const page = await app.open({ width: 375 });
    const { promise: answered, resolve: answer } = Promise.withResolvers();
    await page.route('**/_bp/state/v1', async (route) => { await answered; await route.fallback(); });
    await page.reload();
    await page.locator('#drop').drop({ files: TRIP });
    await shows(page, '$85.25', ['$18.50', '$42.75', '$24.00']);
    answer();
    await says(page, 'Imported 2 expenses.');
    await picker(page).setInputFiles(csv(HEAD, '2026-11-22,Hotel,Travel,80.00', '2026-11-23,Taxi,Travel,12.345'));
    await says(page, 'Row 3: write the amount like 23.40, with at most two decimals.');
    await shows(page, '$1,022.25', ['$12.50', '$1,009.75']);
    await app.shot('375-light-error');

    // WHEN a receipt is chosen and the next visits cannot save, THEN the page says why, keeps the rows and asks for no receipt
    await edit(page, pdf('ticket.pdf'));
    const refuse = async (status, times) => { await page.route('**/_bp/state/v1', (route) => route.fulfill({ status }), { times }); await page.reload(); };
    app.expectError(/status of (404|503)/);
    for (const [status, times, why] of [[503, 2, 'Saving is not available right now. Reload the page or try again later. Until then your'], [404, 1, 'This page does not save sheets. Your']]) {
        await refuse(status, times);
        await expect(page.locator('#mode'), 'reason').toHaveText(`${why} rows stay in this tab. Export CSV keeps them.`);
        await says(page, 'Your unsaved sheet is back.');
        await shows(page, '$1,022.25', ['$12.50', '$1,009.75']);
    }

    // WHEN one answer fails, THEN it is asked again and the page works; an expense being typed is back after a reload
    await refuse(503, 1);
    await says(page, 'Your unsaved sheet is back. Attach again: ticket.pdf (Train ticket).');
    await button(page, 'Add expense').click();
    await page.getByLabel('Description').fill('Museum');
    await amount(page).fill('7');
    await page.reload();
    await says(page, 'The expense you were typing is back.');
    await page.locator('#apply').click();
    await shows(page, '$1,029.25', ['$12.50', '$1,009.75', '$7.00']);
});

test('a failed save is repeated after a reload without a second upload; the author removes the own sheet', async ({ app }) => {
    // GIVEN the author's receipt is uploaded, then the server cannot save the sheet
    const page = await app.owner({ width: 375, now: Date.now() });
    const uploads = [], lost = /^We could not check that your sheet was saved\. /;
    page.on('request', (request) => { if (request.url().endsWith('/_files')) uploads.push(request.method()); });
    const refuse = () => page.route('**/submissions/me', (route) => (route.request().method() === 'PUT' ? route.fulfill({ status: 503 }) : route.fallback()));
    app.expectError(/status of 503/);
    await refuse();
    await byTouch(page, pdf('ticket.pdf'));
    await says(page, lost);

    // WHEN the page is reloaded and the server is back, THEN one press saves the same sheet and the same receipt
    await page.unroute('**/submissions/me');
    await page.reload();
    await button(page, 'Retry save').click();
    await says(page, 'Sheet saved.');
    await shows(page, '$1,023.25', ['$13.50', '$1,009.75'], ['ticket.pdf']);
    expect([stored(app), uploads], 'rows per stored sheet and uploads').toEqual([[2], ['POST']]);

    // WHEN a change fails and the sheet is removed in another tab, THEN Retry keeps the rows and deletes the new receipt
    await refuse();
    const upload = page.waitForResponse((answer) => answer.url().endsWith('/_files'));
    await edit(page, pdf('new.pdf'));
    await save(page, lost);
    const { url } = await (await upload).json();
    const other = await secondTab(page);
    await remove(other, 'Delete saved sheet');
    await says(other, 'Saved sheet deleted.');
    await page.unroute('**/submissions/me');
    await button(page, 'Retry save').click();
    await says(page, 'Your saved sheet was deleted. Your rows are still here: press Save sheet to save them again. Attach again: new.pdf (Train ticket).');
    expect(await read(page, url), 'new receipt').toBe(404);
    await save(page);

    // WHEN the author removes the own sheet from the list, THEN it goes
    await removeSheet(page);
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
        await sheet.locator('#drop').drop({ files: csv(`\uFEFF${HEAD.replaceAll(',', ';')}`, '2026-11-20;"Bus; ""rail""";"Travel\t=2\n""+3";1.012,50', '2026-11-21;=1+1;"x;=1+1;";-0,75') });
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
            [taxis('27/11/2026', '11/28/2026', '05/11/2026'), 'Row 4: 05/11/2026 can mean two days. Write dates as YYYY-MM-DD, like 2026-12-31.'],
            [taxis('31/11/2026'), 'Row 2: write dates as YYYY-MM-DD, like 2026-12-31.'],
            [csv(HEAD.replaceAll(',', ';'), '2026-11-20;Bus;;1,234'), 'Row 2: write the amount like 23.40, with at most two decimals.'],
        ]) {
            await picker(sheet).setInputFiles(file);
            await says(sheet, notice);
        }
        await expect(sheet.locator('#rows .tiny'), 'days and categories').toHaveText([...['', ''].flatMap(() => ['2026-11-20 · Travel =2 "+3', '2026-11-21 · x;=1+1;']),
            '2026-11-05', '2026-11-25', '2026-11-07', '2026-11-27', '2026-11-06', '2026-11-26']);
        expect(sheets(app), 'stored sheets').toEqual([]);
    });
});
