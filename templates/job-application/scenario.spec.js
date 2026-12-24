import { expect, matrix, test } from '../../tests/fixtures.js';

const ADA = { name: 'Ada Marsh', email: 'ada@example.com' };
const SENT = [ADA.name, ADA.email, 'Product designer', '1–2 years', 'ada-marsh.pdf (attached)', 'I like maps.', 'Right away'];
const CHANGED = 'Your saved application changed meanwhile. Your answers are still here: review them and send them again.';
const maybe = (first) => `Your application may not have arrived. ${first}, then press Retry application.`;
const LOST = maybe('Check your connection'), BUSY = maybe('Wait a minute');
const STILL_THERE = (first) => `Your application may still be stored. ${first}, then press Remove my application again.`;
const pdf = (name) => ({ name, mimeType: 'application/pdf', buffer: Buffer.from(`%PDF-1.4 ${name}`) });

// `page` below is a page or the frame around it.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const press = async (page, ...names) => { for (const name of names) await button(page, name).click(); };
const says = (page, text) => expect(page.locator('#status'), 'notice').toHaveText(text);
const sent = (page) => expect(page.locator('#sent dd'), 'what was sent').toHaveText(SENT);
const formError = (page, text) => expect(page.locator('#form > .err'), 'error below').toHaveText(text);
const done = async (page, name, text) => { await press(page, name); await says(page, text); };
const fails = async (page, name, error) => { await press(page, name); await formError(page, error); };
const inSight = async (...parts) => { for (const part of parts) await expect(part, 'in sight').toBeInViewport({ ratio: 1 }); };
// The notice at the top answers a Remove.
const removed = (page) => says(page, 'Removed.').then(() => inSight(page.locator('#status.show')));
const attached = (page) => page.locator('#sent').getByRole('link');
const applications = (app) => app.entries('applications').map((entry) => entry.value);
const names = (app) => applications(app).map(({ name }) => name);
// What a visitor who asks for a stored file gets: its content or the refusal.
const pathOf = (link) => link.evaluate((a) => new URL(a.href).pathname);
const read = (page, path) => page.evaluate(async (url) => { const answer = await fetch(url); return answer.ok ? answer.text() : answer.status; }, path);
// A press counts half a second after the last one, or after the rows moved.
async function removeRow(page, row) {
    await row.getByRole('button').evaluate((e) => e.scrollIntoView({ block: 'end' }));
    for (const name of ['Remove', 'Sure?']) { await page.clock.fastForward(500); await row.getByText(name, { exact: true }).click(); }
}
// `method` is refused with 503, or, when it `arrives`, the connection breaks after it is stored.
const ME = '**/applications/me', mend = (page) => page.unroute(ME);
async function cut(app, page, method, arrives) {
    let lost = false;
    app.expectError(arrives ? /ERR_INTERNET_DISCONNECTED/ : /status of 503/);
    await page.route(ME, async (route) => {
        const cuts = route.request().method() === method;
        if (cuts && arrives) lost = Boolean(await route.fetch());
        return lost ? route.abort('internetdisconnected') : cuts ? route.fulfill({ status: 503 }) : route.fallback();
    });
}
const fill = async (page, answers) => { for (const [label, text] of Object.entries(answers)) await page.getByLabel(label).fill(text); };
async function change(page, { note, file }) {
    await press(page, 'Edit my application', 'Next');
    if (note) await fill(page, { 'Why this role?': note });
    if (file) await page.getByLabel('Choose another PDF').setInputFiles(file);
}
const update = (page, what) => change(page, what).then(() => done(page, 'Update my application', 'Your application is updated.'));

// Fills both steps. The résumé is a file or a link.
async function fillIn(page, { name, email }, resume) {
    await fill(page, { 'Full name': name, Email: email, Phone: '' });
    await button(page, 'Next').tap();
    await page.getByLabel('Role you are applying for').selectOption('Product designer');
    await page.getByLabel('1–2 years').tap();
    if (resume.name) await page.getByLabel('Choose a PDF').setInputFiles(resume);
    await fill(page, { 'Why this role?': 'I like maps.', ...(!resume.name && { 'Link to your résumé': resume }) });
    await page.getByLabel('Right away').tap();
}
const byTouch = (page, person, resume) => fillIn(page, person, resume).then(() => button(page, 'Send application').tap());
async function byKeyboard(page, { name, email }, resume) {
    const type = async (...parts) => { for (const part of parts) await page.keyboard[/^(Tab|Enter|Space|ArrowRight)$/.test(part) ? 'press' : 'type'](part); };
    await type('Tab', name, 'Tab', email, 'Enter', 'Tab', 'Prod', 'Tab', 'Space', 'ArrowRight', 'Tab');
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), type('Space')]);
    await chooser.setFiles(resume);
    await type('Tab', 'Tab', 'Tab', 'I like maps.', 'Tab', 'Space', 'Enter');
}

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: an application with a PDF is sent and stays after a reload`, async ({ app }) => {
        const page = await app.open({ width, theme });
        await expect(page.locator('#send'), 'page is ready').toBeEnabled();
        await app.shot(`${width}-${theme}-start`);
        // WHEN a visitor sends both steps, THEN the page shows what was sent, also after a reload
        const file = pdf('ada-marsh.pdf');
        await act(page, ADA, file);
        await says(page, 'Your application is sent.');
        await inSight(page.getByRole('heading', { name: 'Your application was sent' }), page.locator('.scene'));
        await app.shot(`${width}-${theme}-done`);
        await page.reload().then(() => sent(page));
        const url = await pathOf(attached(page)), size = file.buffer.length;
        expect(applications(app), 'stored').toEqual([{
            v: 1, ...ADA, role: 'designer', years: '1-3', start: 'now', note: 'I like maps.', submissionId: expect.stringMatching(/^[0-9a-f-]{36}$/),
            resume: { id: url.split('/').pop(), url, name: 'ada-marsh.pdf', size, sizeBytes: size, contentType: 'application/pdf' },
        }]);
    });
}

test('an application is private, can be changed and taken back; the author reads and removes it', async ({ app }) => {
    // GIVEN Ada applied with a PDF, WHEN Ben's is refused, THEN a link is enough, and he cannot open her file
    const ada = await app.visitor('ada', { width: 375 }), ben = await app.visitor('ben', { width: 375 });
    await byTouch(ada, ADA, pdf('first.pdf'));
    const first = await pathOf(attached(ada));
    app.expectError(/status of 422/);
    await ben.route('**/_files', (route) => route.fulfill({ status: 422, json: { status: 422, code: 'STATE_FILE_REFUSED', message: 'Refused.' } }));
    await byTouch(ben, { name: 'Ben Okoro', email: 'ben@example.com' }, pdf('refused.pdf'));
    await expect(ben.locator('#e-file'), 'refusal').toHaveText("This file can't be attached. Try another PDF or add a link instead.");
    await ben.getByLabel('Link to your résumé').fill('ben.example.com/cv');
    await done(ben, 'Send application', 'Your application is sent.');
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    expect(await read(ben, first), 'her file').toBe(404);
    // WHEN Ada replaces her PDF, THEN only the new one is stored
    await update(ada, { file: pdf('second.pdf') });
    await expect.poll(() => read(ada, first), 'replaced file').toBe(404);
    // WHEN the author opens the page, THEN both are listed, the last changed first, and the file opens
    const author = await app.owner({ width: 375, now: Date.now() }), rows = author.locator('#owner-list li');
    await expect(rows, 'listed').toHaveText([
        /^Ada Marsh · Product designer1–2 years · Start: Right away · just now · visitor \w{6}ada@example\.comRésumé \(PDF\): second\.pdfI like maps\.Remove$/,
        /^Ben Okoro · Product designer1–2 years · Start: Right away · just now · visitor \w{6}ben@example\.comLink: ben\.example\.comI like maps\.Remove$/,
    ]);
    expect(await read(author, await pathOf(attached(ada))), 'her file').toBe('%PDF-1.4 second.pdf');
    await app.shot('375-light-author').then(() => author.setViewportSize({ width: 320, height: 812 }));
    // WHEN Remove is pressed twice, quickly, or Enter is held, THEN it only asks for a while
    const remove = rows.first().getByRole('button');
    await remove.dblclick();
    await expect(remove, 'question').toHaveText('Sure?');
    await author.clock.fastForward(4_000);
    for (const act of ['down', 'down', 'up']) { await author.keyboard[act]('Enter'); await author.clock.fastForward(500); }
    await expect(remove, 'question').toHaveText('Sure?');
    await author.clock.fastForward(4_000);
    // WHEN her file can't be deleted, THEN its row says why
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await author.route('**/_files/*', (route) => route.abort('internetdisconnected'));
    await removeRow(author, rows.first());
    await inSight(rows.first().getByText("Couldn't reach BrewPage. Check your connection and try again."));
    expect(names(app), 'stored').toEqual(['Ada Marsh', 'Ben Okoro']);
    await author.unroute('**/_files/*');
    // WHEN Ada replaces her PDF while the author's list is open, THEN Remove takes the new file too
    await update(ada, { file: pdf('third.pdf') });
    const third = await pathOf(attached(ada));
    await removeRow(author, rows.first());
    await expect(rows, 'left').toHaveText([/^Ben Okoro/]);
    await expect(remove, 'the next Remove').toBeFocused();
    await removed(author);
    expect(await read(author, third), 'her new file').toBe(404);
    // WHEN the author applies too, THEN the list shows it by itself, and Remove on Ben's takes exactly his
    await byTouch(author, { ...ADA, name: 'Olga Author' }, pdf('own.pdf'));
    await expect(rows, 'listed').toHaveText([/^Olga Author/, /^Ben Okoro/]);
    await removeRow(author, rows.last());
    await expect(rows, 'left').toHaveText([/^Olga Author/]);
    expect(names(app), 'stored').toEqual(['Olga Author']);
});

test('answers stay in the form when the stored application changed elsewhere, or the answer to a send was lost', async ({ app }) => {
    // GIVEN two tabs of Ada: one filled in, the other sent with a link whose letters take nine characters each
    const page = await app.open({ width: 375, now: Date.now() }), note = page.getByLabel('Why this role?');
    await fillIn(page, ADA, pdf('ada-marsh.pdf'));
    const other = await page.context().newPage();
    await other.goto(page.url());
    const link = 'https://example.com/' + '\u65e5'.repeat(270);
    await byTouch(other, { ...ADA, name: 'Ada Two' }, link);
    await says(other, 'Your application is sent.');
    const author = await app.owner({ width: 375, now: Date.now() }), row = author.locator('#owner-list li');
    const none = () => expect(author.locator('#owner-status'), 'empty list').toHaveText(/^No applications yet/);
    const authorRemoves = async () => { await author.reload(); await removeRow(author, row); await removed(author); await none(); };
    await expect(row.getByRole('link'), "author's link").toHaveAttribute('href', new URL(link).href);
    // WHEN this tab sends, THEN its answers wait for a second press, also after a reload
    await fails(page, 'Send application', CHANGED);
    await done(page, 'Send my changes', 'Your application is updated.');
    await sent(page);
    await change(other, { note: 'Typed in the other tab.' });
    await other.reload();
    await formError(other, CHANGED);
    await expect(other.getByLabel('Why this role?'), 'typed note').toHaveValue('Typed in the other tab.');
    // WHEN a new PDF is stored without an answer and the author removes it, THEN the page asks for it again; else a reload shows "sent"
    const sendLost = async (name) => { await cut(app, page, 'PUT', true); await fails(page, name, LOST); await mend(page); };
    const updateLost = (what) => change(page, what).then(() => sendLost('Update my application'));
    await updateLost({ file: pdf('again.pdf') });
    await authorRemoves();
    await page.reload().then(() => fails(page, 'Retry application', CHANGED));
    await press(page, 'Send application');
    await expect(page.locator('#e-file'), 'deleted file').toHaveText('Please choose your PDF again: it is no longer stored.');
    await page.getByLabel('Choose a PDF').setInputFiles(pdf('again.pdf'));
    await sendLost('Send application');
    await page.reload();
    await says(page, 'Your application is sent.');
    // WHEN a lost send is changed, THEN Retry saves the newest answers
    await updateLost({ note: 'Second note.' });
    await note.fill('Third note.');
    await page.reload();
    await done(page, 'Retry application', 'Your application is updated.');
    expect(applications(app).map((entry) => [entry.note, entry.resume.name]), 'stored').toEqual([['Third note.', 'again.pdf']]);
    // WHEN the author removes such a change, THEN the newest answers stay and the PDF is uploaded again
    await updateLost({ note: 'Fourth note.', file: pdf('last.pdf') });
    await note.fill('Fifth note.');
    await authorRemoves();
    await fails(page, 'Retry application', CHANGED);
    await done(page, 'Send application', 'Your application is sent.');
    await expect(page.locator('#sent dd').nth(5), 'newest note').toHaveText('Fifth note.');
    const last = await pathOf(attached(page));
    expect(await read(page, last), 'stored file').toBe('%PDF-1.4 last.pdf');
    // WHEN the answer to her removal is lost and she sends a link, THEN her PDF is deleted too
    await press(page, 'Remove my application');
    await page.clock.fastForward(500);
    await cut(app, page, 'DELETE', true);
    await press(page, 'Yes, remove it');
    await expect(page.locator('#sent .err'), 'error').toHaveText(STILL_THERE('Check your connection'));
    await mend(page);
    await press(page, 'Edit my application', 'Next');
    await fails(page, 'Update my application', CHANGED);
    await page.getByLabel('Link to your résumé').fill('ada.example.com');
    await done(page, 'Send application', 'Your application is sent.');
    await expect.poll(() => read(page, last), 'her file').toBe(404);
});

test('missing answers are named, typed ones survive a reload and a failed send; taking it back asks once', async ({ app }) => {
    // WHEN answers are missing or wrong, THEN each is named and the first one is in sight
    const page = await app.open({ width: 375, now: Date.now() });
    const errors = page.locator('.err:visible'), uploads = [];
    page.on('request', (request) => { if (request.url().endsWith('/_files')) uploads.push(request.method()); });
    await fill(page, { Phone: 'ask me' });
    await press(page, 'Next');
    await expect(errors, 'errors of step 1').toHaveText(['Enter your full name.', 'Enter your email address.', 'Enter a phone number, or leave this empty.']);
    await fill(page, { 'Full name': ADA.name, Email: ADA.email, Phone: '+351 912/345 678 ext 12' });
    await press(page, 'Next');
    await page.getByLabel('Role you are applying for').selectOption('Other');
    await page.getByLabel('Choose a PDF').setInputFiles({ name: 'cv.txt', mimeType: 'text/plain', buffer: Buffer.from('My CV') });
    await press(page, 'Send application');
    await expect(errors, 'errors of step 2').toHaveText(['Name the role you are applying for.', 'Choose your years of experience.',
        'Only PDF files can be attached. Choose a PDF or add a link instead.', 'Choose when you could start.']);
    await expect(page.getByLabel('Which role?'), 'first empty box').toBeFocused();
    await inSight(page.getByRole('heading', { name: 'Step 2 of 2: The role' }), page.getByLabel('Which role?'));
    await app.shot('375-light-error');
    // WHEN the filled form is reloaded, THEN only the file is asked for again
    await press(page, 'Back');
    await fillIn(page, ADA, pdf('ada-marsh.pdf'));
    await page.reload();
    await expect(errors, 'lost file').toHaveText(['Please choose "ada-marsh.pdf" again: a reload does not keep the file.']);
    // WHEN the PDF is uploaded but not saved, THEN the reason stands below; after a reload one press sends the same
    await cut(app, page, 'PUT');
    await page.getByLabel('Choose a PDF').setInputFiles(pdf('ada-marsh.pdf'));
    await fails(page, 'Send application', BUSY);
    await mend(page).then(() => page.reload());
    await expect(errors, 'what is asked').toHaveText(['Your application may not have arrived. Press Retry application to send it.']);
    await press(page, 'Retry application');
    await sent(page);
    expect([names(app), uploads], 'stored applications and uploads').toEqual([['Ada Marsh'], ['POST']]);
    // WHEN she reloads during a change, THEN it is still open, and "Keep what I sent" drops it
    await press(page, 'Edit my application');
    await page.getByLabel('Full name').fill('Ada M');
    await page.reload();
    await expect(page.getByLabel('Full name'), 'changed name').toHaveValue('Ada M');
    await press(page, 'Keep what I sent');
    await sent(page);
    // WHEN taking it back fails, THEN she can still edit it and choose a file; an update without a change says so
    await cut(app, page, 'DELETE');
    await press(page, 'Remove my application');
    await page.clock.runFor(1000);
    await press(page, 'Yes, remove it');
    await expect(page.locator('#sent .err'), 'error below').toHaveText(STILL_THERE('Wait a minute'));
    await change(page, {});
    await expect(page.getByLabel('Choose another PDF'), 'file control').toBeEnabled();
    await done(page, 'Update my application', 'Nothing changed.');
    await mend(page);
    // WHEN a quick second press lands on "Yes", THEN it stays; a calm yes removes all of it
    const file = await pathOf(attached(page));
    await button(page, 'Remove my application').evaluate((e) => e.scrollIntoView({ block: 'end' }));
    await page.clock.pauseAt(Date.now() + 60_000);
    await press(page, 'Remove my application', 'Yes, remove it');
    await expect(button(page, 'Keep it'), 'harmless answer').toBeFocused();
    expect(names(app), 'stored').toEqual(['Ada Marsh']);
    await page.clock.runFor(1000).then(() => page.clock.resume());
    await done(page, 'Yes, remove it', 'Your application was removed.');
    await expect(page.getByRole('heading', { name: 'Step 1 of 2: About you' }), 'empty form').toBeFocused();
    await expect.poll(() => read(page, file), 'her file').toBe(404);
    expect(names(app), 'stored').toEqual([]);
    // WHEN saving fails once, THEN the page works; twice, THEN only the reason is left
    const start = (failures) => page.route('**/_bp/state/v1', (route) => (failures-- > 0 ? route.fulfill({ status: 503 }) : route.fallback())).then(() => page.reload());
    const reason = (text) => expect(page.locator('#note, #form, #steps, .lead, #privacy').filter({ visible: true }), 'reason').toHaveText([text]);
    await start(1);
    await expect(page.locator('#send'), 'page is ready').toBeEnabled();
    await start(2);
    await reason('Sending applications is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await reason('This copy does not collect applications.');
});

// In a frame, without files, addresses stored hidden: how BrewPage shows the template.
test.describe('demo', () => {
    test.use({ demo: true });
    test('in a frame the form takes a link instead of a file and accepts a hidden address again', async ({ app }) => {
        const page = await app.open({ width: 375, framed: true }), form = page.frameLocator('iframe'), gate = Promise.withResolvers();
        await expect(form.locator('#send'), 'page is ready').toBeEnabled();
        await app.shot('375-light-framed');
        const hides = async (route) => route.fulfill({ json: { ...await (await route.fetch()).json(), demo: true } });
        await page.route('**/_bp/state/v1', hides).then(() => page.reload());
        await byTouch(form, ADA, 'https://example.com/cv').then(() => says(form, 'Your application is sent.'));
        // WHEN what is stored comes late, THEN no empty form shows; WHEN only the note is changed, THEN it is saved
        await page.route(ME, (route) => gate.promise.then(() => route.fallback())).then(() => page.reload());
        await expect(form.locator('.loading, #steps, .step').filter({ visible: true }), 'loading').toHaveText(['Loading...']);
        gate.resolve();
        await update(form, { note: 'I draw maps.' });
        expect(applications(app).map(({ email, link, note }) => [email, link, note]), 'stored').toEqual([['a•••@e•••.com', 'https://example.com/cv', 'I draw maps.']]);
        // WHEN she types into it, THEN all of it goes
        await press(form, 'Edit my application').then(() => form.getByLabel('Email').pressSequentially('bob'));
        await expect(form.getByLabel('Email'), 'new address').toHaveValue('bob');
    });
});
