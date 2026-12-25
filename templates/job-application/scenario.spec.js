import { expect, matrix, test } from '../../tests/fixtures.js';

const PHONE = { width: 375 };
const ME = '**/applications/me';
const ADA = { name: 'Ada Marsh', email: 'ada@example.com' };
const SENT = [ADA.name, ADA.email, 'Product designer', '1–2 years', 'ada-marsh.pdf (attached)', 'I like maps.', 'Right away'];
const CHANGED = 'Your saved application changed meanwhile. Your answers are still here: review them and send them again.';
const NOT_ARRIVED = (first) => `Your application may not have arrived. ${first}, then press Retry application.`;
const STILL_THERE = (first) => `Your application may still be stored. ${first}, then press Remove my application again.`;
const LOST_PDF = (name) => `Please choose "${name}" again or press "Remove file": a reload does not keep the file.`;
const pdf = (name) => ({ name, mimeType: 'application/pdf', buffer: Buffer.from(`%PDF-1.4 ${name}`) });

// `page` below is a page or the frame around it: both find elements the same way.
const button = (page, name) => page.getByRole('button', { name, exact: true });
const choosePdf = (page, name) => page.getByLabel(/^Choose (a|another) PDF$/).setInputFiles(pdf(name));
const attached = (page) => page.locator('#sent').getByRole('link');
const applications = (app) => app.entries('applications').map((entry) => entry.value);
const names = (app) => applications(app).map(({ name }) => name);

async function press(page, ...buttons) {
    for (const name of buttons) await button(page, name).click();
}
async function fill(page, answers) {
    for (const [label, text] of Object.entries(answers)) await page.getByLabel(label).fill(text);
}
// Every press on Send, Update, Retry or Remove is answered by the notice at the top, a failed one also by a line below the button.
const says = (page, text) => expect(page.locator('#status'), 'notice').toHaveText(text);
const failed = (page, text) => expect(page.locator('#form > .err'), 'error below').toHaveText(text);
async function done(page, name, notice) {
    await press(page, name);
    await says(page, notice);
}
async function fails(page, name, error) {
    await press(page, name);
    await failed(page, error);
}
const sent = (page) => expect(page.locator('#sent dd'), 'what was sent').toHaveText(SENT);

// What a visitor who asks for a stored file gets: its content or the refusal.
const pathOf = (link) => link.evaluate((a) => new URL(a.href).pathname);
const read = (page, path) => page.evaluate(async (url) => { const answer = await fetch(url); return answer.ok ? answer.text() : answer.status; }, path);

// The server does what `method` asks for, then the connection is gone until page.unroute(ME).
async function goesOffline(app, page, method) {
    let gone = false;
    app.expectError(/ERR_INTERNET_DISCONNECTED/);
    await page.route(ME, async (route) => {
        if (route.request().method() === method) gone = Boolean(await route.fetch());
        return gone ? route.abort('internetdisconnected') : route.fallback();
    });
}

async function change(page, { note, file }) {
    await press(page, 'Edit my application', 'Next');
    if (note) await fill(page, { 'Why this role?': note });
    if (file) await choosePdf(page, file);
}
async function update(page, what) {
    await change(page, what);
    await done(page, 'Update my application', 'Your application is updated.');
}
async function updateLost(app, page, what) {
    await change(page, what);
    await goesOffline(app, page, 'PUT');
    await fails(page, 'Update my application', NOT_ARRIVED('Check your connection'));
    await page.unroute(ME);
}

// "Yes" counts half a second after the question.
async function takeBack(page) {
    await press(page, 'Remove my application');
    await page.clock.fastForward(500);
    await press(page, 'Yes, remove it');
}

// Fills both steps. The résumé is a file or a link.
async function fillIn(page, { name, email }, { file, link }) {
    await fill(page, { 'Full name': name, Email: email, Phone: '' });
    await button(page, 'Next').tap();
    await page.getByLabel('Role you are applying for').selectOption('Product designer');
    await page.getByLabel('1–2 years').tap();
    if (file) await choosePdf(page, file);
    if (link) await fill(page, { 'Link to your résumé': link });
    await fill(page, { 'Why this role?': 'I like maps.' });
    await page.getByLabel('Right away').tap();
}
async function byTouch(page, person, resume) {
    await fillIn(page, person, resume);
    await button(page, 'Send application').tap();
}
async function byKeyboard(page, { name, email }, { file }) {
    const type = async (...parts) => { for (const part of parts) await page.keyboard[/^(Tab|Enter|Space|ArrowRight)$/.test(part) ? 'press' : 'type'](part); };
    await type('Tab', name, 'Tab', email, 'Enter', 'Tab', 'Prod', 'Tab', 'Space', 'ArrowRight', 'Tab');
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), type('Space')]);
    await chooser.setFiles(pdf(file));
    await type('Tab', 'Tab', 'Tab', 'I like maps.', 'Tab', 'Space', 'Enter');
}

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: an application with a PDF is sent and stays after a reload`, async ({ app }) => {
        const page = await app.open({ width, theme });
        await expect(page.locator('#send'), 'page is ready').toBeEnabled();
        await app.shot(`${width}-${theme}-start`);

        // WHEN a visitor sends both steps, THEN the page shows what was sent, also after a reload
        await act(page, ADA, { file: 'ada-marsh.pdf' });
        await says(page, 'Your application is sent.');
        await expect(page.getByRole('heading', { name: 'Your application was sent' }), 'confirmation').toBeInViewport({ ratio: 1 });
        await app.shot(`${width}-${theme}-done`);
        await page.reload();
        await sent(page);
        const url = await pathOf(attached(page)), size = pdf('ada-marsh.pdf').buffer.length;
        expect(applications(app), 'stored').toEqual([{
            v: 1, ...ADA, role: 'designer', years: '1-3', start: 'now', note: 'I like maps.', submissionId: expect.stringMatching(/^[0-9a-f-]{36}$/),
            resume: { id: url.split('/').pop(), url, name: 'ada-marsh.pdf', size, sizeBytes: size, contentType: 'application/pdf' },
        }]);
    });
}

// The headings and questions under the notice; reduced motion lets it stand still at once.
const covered = (page) => page.evaluate(() => {
    const box = (el) => el.getBoundingClientRect(), notice = box(document.querySelector('#status.show'));
    return [...document.querySelectorAll('h1, h2, legend, .f > label')].filter((el) => {
        const { left, right, top, bottom, width } = box(el);
        return width && left < notice.right && right > notice.left && top < notice.bottom && bottom > notice.top;
    }).map((el) => el.textContent);
});
for (const width of [375, 960, 1280]) {
    test(`${width} px: the notice of a refused step covers no title, heading or question`, async ({ app }) => {
        const page = await app.open({ width, reducedMotion: true });
        await done(page, 'Next', 'Please check 2 answers.');
        expect(await covered(page), 'covered in step 1').toEqual([]);
        await fill(page, { 'Full name': ADA.name, Email: ADA.email });
        await press(page, 'Next');
        await page.getByLabel('Role you are applying for').selectOption('Other');
        await done(page, 'Send application', 'Please check 4 answers.');
        expect(await covered(page), 'covered in step 2').toEqual([]);
        await page.getByLabel('Role you are applying for').selectOption('Product designer');
        await page.getByLabel('1–2 years').check();
        await done(page, 'Send application', 'Please check 2 answers.');
        expect(await covered(page), 'covered at the résumé').toEqual([]);
    });
}

test('an application is private and can be changed; the author reads and removes it', async ({ app }) => {
    // GIVEN Ada applied with a PDF, WHEN Ben's is refused, THEN a link is enough, and he cannot open her file
    const ada = await app.visitor('ada', PHONE), ben = await app.visitor('ben', PHONE);
    await byTouch(ada, ADA, { file: 'first.pdf' });
    const first = await pathOf(attached(ada));
    await app.refuse(ben, '**/_files', { method: 'POST', status: 422, json: { code: 'STATE_FILE_REFUSED', message: 'Refused.' } });
    await byTouch(ben, { name: 'Ben Okoro', email: 'ben@example.com' }, { file: 'refused.pdf' });
    await expect(ben.locator('#e-file'), 'refusal').toHaveText("This file can't be attached. Try another PDF or add a link instead.");
    await fill(ben, { 'Link to your résumé': 'ben.example.com/cv' });

    // WHEN a reload takes the PDF he chose beside the link, THEN Send stops there until he removes it
    await choosePdf(ben, 'lost.pdf');
    await ben.reload();
    await done(ben, 'Send application', 'Please check 1 answer.');
    await expect(ben.locator('#e-file'), 'lost file').toHaveText(LOST_PDF('lost.pdf'));
    await press(ben, 'Remove file');
    await done(ben, 'Send application', 'Your application is sent.');
    await expect(ben.getByText('Only you', { exact: true }), 'author view').toBeHidden();
    expect(await read(ben, first), 'her file').toBe(404);

    // WHEN Ada replaces her PDF, THEN only the new one is stored
    await update(ada, { file: 'second.pdf' });
    await expect.poll(() => read(ada, first), 'replaced file').toBe(404);

    // WHEN the author opens the page, THEN both are listed, the last changed first, and the file opens
    const author = await app.owner({ ...PHONE, now: Date.now() }), rows = author.locator('#owner-list li');
    await expect(rows, 'listed').toHaveText([
        /^Ada Marsh · Product designer1–2 years · Start: Right away · just now · visitor \w{6}ada@example\.comRésumé \(PDF\): second\.pdfI like maps\.Remove$/,
        /^Ben Okoro · Product designer1–2 years · Start: Right away · just now · visitor \w{6}ben@example\.comLink: ben\.example\.comI like maps\.Remove$/,
    ]);
    expect(await read(author, await pathOf(attached(ada))), 'her file').toBe('%PDF-1.4 second.pdf');
    await app.shot('375-light-author');

    // WHEN a slip, a lost connection or a file that can't be deleted stops Remove, THEN the row says why and nothing goes
    await app.nearlyRemoveRow(author, rows.first());
    await app.refuse(author, '**/_files/*', { method: 'DELETE', json: { message: 'The file is busy.' } });
    await app.removeRow(author, rows.first());
    await expect(rows.first().getByText('The file is busy.'), 'reason in the row').toBeInViewport({ ratio: 1 });
    expect(names(app), 'stored').toEqual(['Ada Marsh', 'Ben Okoro']);

    // WHEN Ada replaces her PDF while the author's list is open, THEN Remove takes exactly her application and the new file too
    await update(ada, { file: 'third.pdf' });
    const third = await pathOf(attached(ada));
    await app.removeRow(author, rows.first());
    await expect(author.locator('#status', { hasText: /^Removed\.$/ }), 'notice').toBeInViewport({ ratio: 1 });
    await expect(rows, 'left').toHaveText([/^Ben Okoro/]);
    await expect(rows.getByRole('button'), 'the next Remove').toBeFocused();
    expect(await read(author, third), 'her new file').toBe(404);
    expect(names(app), 'stored').toEqual(['Ben Okoro']);
});

test('answers stay in the form when the stored application changed elsewhere or the answer to a send was lost', async ({ app }) => {
    // GIVEN two tabs of Ada: one filled in, the other sent
    const page = await app.open({ ...PHONE, now: Date.now() }), note = page.getByLabel('Why this role?');
    await fillIn(page, ADA, { file: 'ada-marsh.pdf' });
    const other = await app.tab(page);
    await byTouch(other, { ...ADA, name: 'Ada Two' }, { link: 'https://example.com/cv' });
    await says(other, 'Your application is sent.');

    // WHEN the first tab sends too, THEN its answers wait for a second press
    await fails(page, 'Send application', CHANGED);
    await done(page, 'Send my changes', 'Your application is updated.');
    await sent(page);

    // WHEN the other tab changes the old one and is reloaded, THEN what was typed there is still in the form
    await change(other, { note: 'Typed in the other tab.' });
    await other.reload();
    await failed(other, CHANGED);
    await expect(other.getByLabel('Why this role?'), 'typed note').toHaveValue('Typed in the other tab.');

    // WHEN the answer to an update is lost and she types on, THEN Retry saves the newest answers, also after a reload
    await updateLost(app, page, { note: 'Second note.' });
    await note.fill('Third note.');
    await page.reload();
    await done(page, 'Retry application', 'Your application is updated.');
    expect(applications(app).map((entry) => [entry.note, entry.resume.name]), 'stored').toEqual([['Third note.', 'ada-marsh.pdf']]);

    // WHEN she types nothing more, THEN a reload shows that it did arrive
    await updateLost(app, page, { note: 'Fourth note.', file: 'again.pdf' });
    await page.reload();
    await says(page, 'Your application is updated.');
    await expect(attached(page), 'new file').toHaveText('again.pdf (attached)');

    // WHEN the author removes such an update with its PDF, THEN the answers are still there and the page asks for the PDF again
    await updateLost(app, page, { note: 'Fifth note.', file: 'last.pdf' });
    const author = await app.owner({ ...PHONE, now: Date.now() });
    await app.removeRow(author, author.locator('#owner-list li'));
    await expect(author.locator('#owner-status'), 'empty list').toHaveText(/^No applications yet/);
    await page.reload();
    await fails(page, 'Retry application', CHANGED);
    // Nobody knows yet whether the PDF is still there: nothing is sent without it.
    await app.refuse(page, '**/_files/*');
    await fails(page, 'Send application', "Couldn't reach BrewPage. Check your connection and try again.");
    await press(page, 'Send application');
    const deleted = () => expect(page.locator('#e-file'), 'deleted file').toHaveText('Please choose your PDF again: it is no longer stored.');
    await deleted();
    // A link beside it does not send the answers without the PDF either.
    await fill(page, { 'Link to your résumé': 'https://example.com/cv' });
    await press(page, 'Send application');
    await deleted();
    await choosePdf(page, 'last.pdf');
    await done(page, 'Send application', 'Your application is sent.');
    expect(applications(app).map((entry) => [entry.note, entry.resume.name]), 'stored').toEqual([['Fifth note.', 'last.pdf']]);
    expect(await read(page, await pathOf(attached(page))), 'stored file').toBe('%PDF-1.4 last.pdf');

    // WHEN the author changes an own application while another tab removes it, THEN Remove at its old row leaves what was typed
    const own = author.locator('#owner-list li', { hasText: 'Grace Hall' });
    await byTouch(author, { ...ADA, name: 'Grace Hall' }, { link: 'https://example.com/cv' });
    const tab = await app.tab(author);
    await change(author, { note: 'Typed here.' });
    await takeBack(tab);
    await says(tab, 'Your application was removed.');
    await app.removeRow(author, own);
    await failed(author, CHANGED);
    await expect(own, 'old row').toHaveCount(0);
    await done(author, 'Send application', 'Your application is sent.');
    expect(applications(app).map((entry) => entry.note), 'stored').toEqual(['Fifth note.', 'Typed here.']);
});

test('missing answers are named, typed ones survive a reload and a failed send; taking it back asks once', async ({ app }) => {
    // WHEN answers are missing or wrong, THEN each is named and the first one is waiting
    const page = await app.open({ ...PHONE, now: Date.now() }), errors = page.locator('.err:visible');
    await fill(page, { Phone: 'ask me' });
    await press(page, 'Next');
    await expect(errors, 'errors of step 1').toHaveText(['Enter your full name.', 'Enter your email address.', 'Enter a phone number, or leave this empty.']);
    await expect(page.getByLabel('Email'), 'read out with the field').toHaveAccessibleDescription('! Enter your email address.');
    await fill(page, { 'Full name': ADA.name, Email: ADA.email, Phone: '+351 912/345 678 ext 12' });
    await press(page, 'Next');
    await page.getByLabel('Role you are applying for').selectOption('Other');
    await page.getByLabel('Choose a PDF').setInputFiles({ name: 'cv.txt', mimeType: 'text/plain', buffer: Buffer.from('My CV') });
    await press(page, 'Send application');
    await expect(errors, 'errors of step 2').toHaveText(['Name the role you are applying for.', 'Choose your years of experience.',
        'Only PDF files can be attached. Choose a PDF or add a link instead.', 'Choose when you could start.']);
    await expect(page.getByLabel('Which role?'), 'first empty box').toBeFocused();
    await app.shot('375-light-error');

    // WHEN the filled form is reloaded, THEN only the file is asked for again
    await press(page, 'Back');
    await fillIn(page, ADA, { file: 'ada-marsh.pdf' });
    await page.reload();
    await expect(errors, 'lost file').toHaveText([LOST_PDF('ada-marsh.pdf')]);

    // WHEN the PDF is uploaded but the application is not saved, THEN the reason stands below; after a reload one press sends the same
    await app.refuse(page, ME, { method: 'PUT', times: Infinity });
    await choosePdf(page, 'ada-marsh.pdf');
    await fails(page, 'Send application', NOT_ARRIVED('Wait a minute'));
    expect(names(app), 'stored').toEqual([]);
    await page.unroute(ME);
    await page.reload();
    await expect(errors, 'what is asked').toHaveText(['Your application may not have arrived. Press Retry application to send it.']);
    await press(page, 'Retry application');
    await sent(page);

    // WHEN she reloads during a change, THEN it is still open, and "Keep what I sent" drops it
    await press(page, 'Edit my application');
    await fill(page, { 'Full name': 'Ada M' });
    await page.reload();
    await expect(page.getByLabel('Full name'), 'changed name').toHaveValue('Ada M');
    await press(page, 'Keep what I sent');
    await sent(page);

    // WHEN a quick second press lands on "Yes", THEN it only asks
    const file = await pathOf(attached(page)), error = page.locator('#sent .err');
    await page.clock.pauseAt(Date.now() + 60_000);
    await press(page, 'Remove my application', 'Yes, remove it');
    await expect(button(page, 'Keep it'), 'harmless answer').toBeFocused();
    expect(names(app), 'stored').toEqual([ADA.name]);
    await page.clock.resume();

    // WHEN the server refuses to take it back, THEN the page says so, and she can still edit it
    await app.refuse(page, ME, { method: 'DELETE', times: Infinity });
    await page.clock.fastForward(500);
    await press(page, 'Yes, remove it');
    await expect(error, 'error below').toHaveText(STILL_THERE('Wait a minute'));
    await page.unroute(ME);
    await change(page, {});
    await expect(page.getByLabel('Choose another PDF'), 'file control').toBeEnabled();
    await done(page, 'Update my application', 'Nothing changed.');

    // WHEN it is taken back but the answer is lost, THEN she presses once more, as the page says, and her file goes too
    await goesOffline(app, page, 'DELETE');
    await takeBack(page);
    await expect(error, 'error below').toHaveText(STILL_THERE('Check your connection'));
    await page.unroute(ME);
    await takeBack(page);
    await says(page, 'Your application was removed.');
    await expect(page.getByRole('heading', { name: 'Step 1 of 2: About you' }), 'empty form').toBeFocused();
    await expect.poll(() => read(page, file), 'her file').toBe(404);
    expect(names(app), 'stored').toEqual([]);

    // WHEN a browser blocks cookies, THEN Send says what is missing
    const ben = await app.visitor('ben', PHONE);
    await app.withoutCookies(ben);
    await byTouch(ben, ADA, { link: 'https://example.com/cv' });
    await failed(ben, 'Saving needs cookies. Allow cookies for this page, then reload.');

    // WHEN saving fails once, THEN the page works; for longer, it says when to come back; on a copy that never saves, only that
    const reason = (text) => expect(page.locator('#note, #form, #steps, .lead, #privacy').filter({ visible: true }), 'only the reason').toHaveText([text]);
    await app.refuse(page, '**/_bp/state/v1');
    await page.reload();
    await expect(page.locator('#send'), 'page is ready').toBeEnabled();
    await app.refuse(page, '**/_bp/state/v1', { times: 2 });
    await page.reload();
    await reason('Sending applications is not available right now. Reload the page or try again later.');
    await app.withoutPageData(page);
    await reason('This copy does not collect applications.');
});

// The page as BrewPage demonstrates it: in a frame, without files, with addresses stored hidden.
test.describe('with the settings of demo.json', () => {
    test.use({ demo: true });
    test('in a frame the form takes a link instead of a file and accepts a hidden address again', async ({ app }) => {
        const page = await app.open({ ...PHONE, framed: true }), form = page.frameLocator('iframe');
        await expect(form.locator('#send'), 'page is ready').toBeEnabled();
        await app.shot('375-light-framed');
        await page.route('**/_bp/state/v1', async (route) => route.fulfill({ json: { ...await (await route.fetch()).json(), demo: true } }));
        await page.reload();
        await byTouch(form, ADA, { link: 'https://example.com/cv' });
        await says(form, 'Your application is sent.');

        // WHEN the stored application comes late, THEN no empty form shows; WHEN only the note is changed, THEN it is saved
        const arrives = await app.hold(page, ME, { method: 'GET' });
        await page.reload();
        await expect(form.locator('.loading, #steps, .step').filter({ visible: true }), 'loading').toHaveText(['Loading...']);
        arrives();
        await update(form, { note: 'I draw maps.' });
        const stored = applications(app).map(({ email, link, note }) => [email, link, note]);
        expect(stored, 'stored').toEqual([['a•••@e•••.com', 'https://example.com/cv', 'I draw maps.']]);

        // WHEN she types into the hidden address, THEN all of it goes
        await press(form, 'Edit my application');
        await form.getByLabel('Email').pressSequentially('bob');
        await expect(form.getByLabel('Email'), 'new address').toHaveValue('bob');
    });
});
