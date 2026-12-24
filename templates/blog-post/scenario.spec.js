import { expect, matrix, test } from '../../tests/fixtures.js';

const TITLE = 'What a year of balcony tomatoes taught me';
const PICTURE = 'Three tomato plants in clay pots along a balcony railing; the one by the drainpipe is the tallest';
const HOME = 'https://brewpage.app/templates/blog-post';
const PAPER = { light: 'rgb(250, 247, 242)', dark: 'rgb(20, 18, 15)' };
// No input means no error, and the author sees what everybody sees: those pictures show the start too.
const ALSO = { '375-light': ['error', 'author'] };

// `page` below is a page or the frame around it: both find elements the same way.
const link = (page) => page.getByRole('link', { name: 'BrewPage template: Blog post', exact: true });

// The post saves nothing; its controls are the links at the end. They open beside the post, which stays where it is.
async function opensTemplate(page, act) {
    await page.context().route(HOME, (route) => route.fulfill({ contentType: 'text/html', body: '<h1>Blog post</h1>' }));
    const opened = page.waitForEvent('popup');
    await act();
    await expect((await opened).getByRole('heading'), 'page in the new tab').toHaveText('Blog post');
}

const byTouch = (page) => link(page).tap();
const byKeyboard = async (page) => {
    await page.keyboard.press('Tab');
    await expect(link(page), 'first stop of Tab').toBeFocused();
    await page.keyboard.press('Enter');
};

for (const { width, theme, act } of matrix(byTouch, byKeyboard)) {
    test(`${width} px ${theme}: the post reads from the title to the links at its end`, async ({ app }) => {
        // GIVEN a reader whose device is set to light or dark
        const page = await app.open({ width, theme });
        await expect(page, 'name of the tab').toHaveTitle(TITLE);
        await expect(page.getByRole('heading'), 'headings').toHaveText([TITLE, 'Water less often, but deeper']);
        await expect(page.getByText('Lena Park'), 'who wrote it').toBeInViewport();
        await expect(page.locator('body'), 'paper').toHaveCSS('background-color', PAPER[theme]);
        for (const name of ['start', ...ALSO[`${width}-${theme}`] ?? []]) await app.shot(`${width}-${theme}-${name}`);

        // WHEN they read to the end, THEN the picture has its text and no line runs out of the screen
        await page.keyboard.press('End');
        await expect(link(page), 'links at the end').toBeInViewport();
        await expect(page.getByRole('img', { name: PICTURE }), 'picture').toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth), 'width of the page').toBe(width);
        await app.shot(`${width}-${theme}-done`);

        // WHEN they follow the first link, THEN it opens in a new tab and the post stays open
        await opensTemplate(page, () => act(page));
        await expect(page, 'name of the first tab').toHaveTitle(TITLE);
    });
}

test('works inside a frame on another page', async ({ app }) => {
    const page = await app.open({ width: 375, framed: true });
    const post = page.frameLocator('iframe');
    await expect(post.getByRole('heading', { level: 1 }), 'title').toHaveText(TITLE);
    await app.shot('375-light-framed');
    await opensTemplate(page, () => link(post).click());
    await expect(post.getByRole('heading', { level: 1 }), 'title').toHaveText(TITLE);
});
