// Writes template footers, generated README parts, the gallery and llms.txt: docs.mjs [<slug>...]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const ROOT = join(import.meta.dirname, '..');
export const REPO = 'https://github.com/kochetkov-ma/brewpage-templates';
const SITE = 'https://brewpage.app';
const YASNA = 'https://yasna.bot/en/';
const live = (slug) => `${SITE}/templates/${slug}`;
const raw = (slug) => `https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/${slug}`;
// Card width: two a row in the 294 px text column of a 360 px phone, four in the root's 638 px on a 1000 px screen.
const CARD = 135;
export const GROUPS = ['Games', 'Learn and pick', 'Forms and votes', 'Events and groups', 'Planners', 'Pages'];
const LICENCE = 'Use, change and publish the templates freely, also for business; do not offer them as a template set or a service like BrewPage.';
const CHOICES = '"choices" of the settings block that goes out as "state"';
// Templates whose content stands in several places: in the page and in lambda.js, or in the page and its settings block.
const TWICE = {
    'riddle-lock': 'The riddle stands in the page and in lambda.js: change it in both, and never put the answer into the page.',
    booking: 'The times stand in the page and in lambda.js: change them in both.',
    'bring-list': `The things to bring stand in the rows (data-item) and in ${CHOICES}: change them in both, spelled alike, or new things count as "other".`,
    poll: `Each option stands in its row (.opt), its bar (.bar), NAMES and ${CHOICES}: use the same id in all four, or its votes are not counted.`,
    'lead-form': `Each session stands in its tile (.radio), TIME, sessionOf() and ${CHOICES}: use the same id in all four, or its sign-ups are not counted.`,
    rsvp: `Each answer stands in its button (name="coming"), its part of .totals, ANSWERS and ${CHOICES}: use the same id in all four, or its replies are not counted.`,
    'advanced-form': `Each kind of shop stands in its button (name="type") and in ${CHOICES}: use the same id in both, or it counts as "Another kind", whose id "other" never goes into the list.`,
    feedback: `The number of stars stands in the star buttons, #bars, WORDS, MOUTHS, ratingOf(), avgOf(), starsOf(), showResult() and ${CHOICES}: change it in all of them, or new ratings are not counted.`,
};
const GITHUB_MARK = 'M12 .5C5.73.5.66 5.58.66 11.84c0 4.95 3.21 9.15 7.67 10.63.56.1.77-.24.77-.54 0-.27-.01-.97-.02-1.9-3.12.68-3.78-1.5-3.78-1.5-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.68.08-.68 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.63 1.22 3.28.94.1-.73.39-1.22.71-1.5-2.49-.28-5.11-1.25-5.11-5.54 0-1.22.44-2.22 1.15-3.01-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.08 1.15.89-.25 1.85-.37 2.8-.38.95.01 1.91.13 2.8.38 2.14-1.45 3.08-1.15 3.08-1.15.61 1.54.22 2.68.11 2.96.71.79 1.15 1.79 1.15 3.01 0 4.3-2.62 5.25-5.12 5.53.4.35.76 1.02.76 2.07 0 1.49-.01 2.7-.01 3.07 0 .3.2.65.78.54 4.45-1.49 7.66-5.69 7.66-10.63C23.34 5.58 18.26.5 12 .5z';

export const has = (path) => existsSync(join(ROOT, path));
export const read = (path) => readFileSync(join(ROOT, path), 'utf8');
export const rows = () => JSON.parse(read('templates.json'));
// The Page data settings a template carries in its source.
export const settings = (slug) => JSON.parse(read(`templates/${slug}/index.html`)
    .match(/<script type="application\/json" id="bp-template-state">(.*?)<\/script>/s)?.[1] ?? '{}');
const escapeHtml = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// A row of templates.json plus what its source says: lists of saved data, server code, tags, the next two of its group, four for its README.
function facts(row, index, all) {
    const lists = Object.entries(settings(row.slug).collections ?? {});
    const lambda = has(`templates/${row.slug}/lambda.js`);
    const tags = new Set([...row.tags, ...lists.map(([, list]) => list.mode)]);
    if (lists.some(([, list]) => list.files)) tags.add('files');
    if (lambda) tags.add('server-code');
    if (!lists.length) tags.add('no-data');
    const group = all.filter((other) => other.group === row.group);
    const next = (step) => group[(group.indexOf(row) + step) % group.length];
    // Own group first; a small group is filled up from the templates behind it, each row from another place.
    const place = group.indexOf(row), rest = all.filter((other) => other.group !== row.group);
    const start = all.indexOf(group[0]) + place * 2;
    const more = [...group.slice(place + 1), ...group.slice(0, place), ...rest.map((_, i) => rest[(start + i) % rest.length])].slice(0, 4);
    return { ...row, lists, lambda, tags: [...tags].join(', '), neighbours: [next(1), next(2)], more };
}

// Goes between the gen:links marks; a new page needs both at the end of its <footer>.
function footer({ slug, name, neighbours }) {
    const readme = `${REPO}/blob/main/templates/${slug}/README.md`;
    const link = (href, text, rel = 'noopener') => `<a href="${href}" target="_blank" rel="${rel}">${text}</a>`;
    const outside = (href, text) => link(href, text, 'noopener nofollow');
    return `<style>
#bp-links { margin: 0 -.3rem; font-size: .75rem; }
#bp-links a { display: inline-flex; align-items: center; gap: .4em; min-height: 24px; margin-inline: .3rem; padding: 0; vertical-align: top; color: inherit; }
#bp-links svg { width: 1.2em; height: 1.2em; fill: currentColor; }
</style>
<nav id="bp-links" aria-label="About this template">
${link(live(slug), `BrewPage template: ${escapeHtml(name)}`)}
${neighbours.map((other) => link(live(other.slug), escapeHtml(other.name))).join(' ')} ${link(`${SITE}/templates`, 'All templates')}
${outside(readme, `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${GITHUB_MARK}"/></svg>Code on GitHub`)}
${outside(`${readme}#make-it-with-yasna`, 'Make one with a Yasna prompt')} ${outside(YASNA, 'Yasna, a personal cloud AI agent')}
</nav>`;
}

// The three files hero.mjs writes; a set that is not complete is not used.
export const HERO = ['', '-still', '-card'];
export const hero = (slug, kind) => `media/hero/${slug}${kind}.webp`;
export const hasHero = (slug) => HERO.every((kind) => has(hero(slug, kind)));

const motion = (base, moving, still, width, alt) => `<picture><source media="(prefers-reduced-motion: reduce)" srcset="${base}${still}">`
    + `<img src="${base}${moving}" width="${width}" alt="${escapeHtml(alt)}"></picture>`;

// Top of a README: the hero, else the 480 px GIF with its still, else the still; without all of them nothing.
function top({ slug, name, line }) {
    const base = '../../', alt = `${name}: ${line}`, still = `media/${slug}.webp`;
    if (hasHero(slug)) return motion(base, hero(slug, ''), hero(slug, '-still'), 520, alt);
    if (has(`media/${slug}.gif`)) return motion(base, `media/${slug}.gif`, still, 480, alt);
    return has(still) ? `<img src="${base}${still}" width="480" alt="${escapeHtml(alt)}">` : '';
}

// Centred top of a README, name and actions in sight on a desktop; `# Name` stays Markdown, a line of links may end with a dot, never start with one.
function opening(url, picture, name, line, actions) {
    const [first, ...others] = actions.map(([text, href]) => `[${text.replaceAll(' ', '&nbsp;')}](${href})`);
    return ['<div align="center">', picture && `<a href="${url}">${picture}</a>`, `# ${name}`, line,
        [`**${first}**`, ...others].join('&nbsp;· '), '</div>'].filter(Boolean).join('\n\n');
}

// Small linked pictures in running text: they wrap by themselves, two on a phone, more on a wide screen.
const cards = (templates, base, readme) => templates.map(({ slug, name }) => {
    const image = hasHero(slug) ? hero(slug, '-card') : `media/${slug}.webp`;
    return has(image) ? `<a href="${readme(slug)}"><img src="${base}${image}" width="${CARD}" alt="${escapeHtml(name)}"></a>` : '';
}).filter(Boolean).join(' ');

// Each prompt works alone: people copy one. No punctuation right after an address: agents take it for a part of it.
function prompts({ slug, lists, lambda }) {
    const page = `${raw(slug)}/index.html`;
    const saves = lists.length > 0;
    const keep = saves ? 'Keep the list names, keys and the owner block.' : 'Keep the layout and the footer.';
    const publish = `Read ${SITE}/llms.txt and then publish the page on BrewPage: send the HTML as "content"`
        + (saves ? ' and the JSON of its <script id="bp-template-state"> block as "state"' : '')
        + (lambda ? `, and the code of ${raw(slug)}/lambda.js as "lambda" (needs a free BrewPage profile)` : '')
        + '. Give me the link, and give the private manage link to me only.';
    const both = TWICE[slug] ? ` ${TWICE[slug]}` : '';
    const files = `The file ${page} is its template${lambda ? ` and ${raw(slug)}/lambda.js is its server code` : ''}.${both}`;
    return [
        ['Take it as it is', `Take the page ${page} without changing it. ${publish}`],
        ['Make my copy', `Use ${page} as the start of my own page. Ask me for my content first. ${keep}${both} ${publish}`],
        ['Improve it', `Take the page ${page} and make one change: [describe it]. Change nothing else. ${keep}${both} ${publish}`],
        ['Work with my page', `Update my published BrewPage page [paste its link] in place: [describe the change]. ${files} Read ${SITE}/llms.txt and ask me for the page's private manage link. Start from the page as it is published now. ${keep}${saves ? ' Do not delete saved entries.' : ''} Do not publish a new page.`],
    ];
}

// Numbers in a row as 0-31, other choices one by one.
const span = (values) => (values.every((value, i) => Number(value) === Number(values[0]) + i) ? `${values[0]}-${values.at(-1)}` : values.join(', '));

function stateLine({ lists }) {
    if (!lists.length) return 'State: none, the page saves nothing.';
    const describe = ([name, list]) => [
        `\`${name}\` ${list.mode}`, list.write && `write ${list.write}`,
        list.maxDocsPerVisitor && `${list.maxDocsPerVisitor} per visitor`, list.index && `index ${list.index}`, list.files && 'files',
        ...Object.entries(list.choices ?? {}).map(([key, values]) => `${key}: ${span(values)}`),
    ].filter(Boolean).join(', ');
    return `State: ${lists.map(describe).join('; ')}. Saving works only on a page published on BrewPage.`;
}

// One sentence a line: a code block does not wrap.
const copyBlock = (text) => `\`\`\`text\n${text.replace(/(?<=[.\])]) (?=[A-Z])/g, '\n')}\n\`\`\``;

function yasnaPart(slug) {
    const prompt = `Make me a page like this BrewPage template: ${live(slug)}\nAsk me what to change, then publish it and give me the link.`;
    return ['## Make it with Yasna', `Copy this prompt and send it to [Yasna](${YASNA}), a personal cloud AI agent.`, copyBlock(prompt)].join('\n\n');
}

function copyPart(template, text) {
    const how = template.lambda
        ? 'The button **Publish my copy** on the live page leaves out the server code, so send this prompt to your AI agent. It asks for your content first and needs a free BrewPage profile.'
        : `Press **Publish my copy** on the [live page](${live(template.slug)}), or send this prompt to your AI agent. It asks for your content first.`;
    return ['## Make my copy', how, copyBlock(text)].join('\n\n');
}

const FILES = {
    'index.html': 'the whole page', 'lambda.js': 'server code', 'demo.json': 'settings of the public demo',
    'scenario.md': 'steps walked by hand', 'scenario.spec.js': 'browser test',
};

function readmeParts(template) {
    const { slug, name, line, tags, more } = template;
    const { 'Make my copy': copy, ...others } = Object.fromEntries(prompts(template));
    return {
        head: opening(live(slug), top(template), name, line, [
            ['Open it live', live(slug)], ['Make my copy', '#make-my-copy'], ['Make it with Yasna', '#make-it-with-yasna'], ['Code', 'index.html'],
        ]),
        use: [
            copyPart(template, copy), yasnaPart(slug),
            '<details>\n<summary>More prompts: take it as it is, improve it, change a page you published</summary>\n<br>',
            ...Object.entries(others).map(([title, text]) => `**${title}**\n${copyBlock(text)}`), '</details>',
            '## More templates', cards(more, '../../', (other) => `../${other}/README.md`),
            [...more.map((other) => `[${other.name}](../${other.slug}/README.md)`), '**[All templates](../../README.md#templates)**'].join(' · '),
        ].join('\n\n'),
        state: [
            '<details>\n<summary><b>For AI agents and developers</b></summary>\n<br>', `Tags: ${tags}`,
            `Files: ${Object.entries(FILES).filter(([file]) => has(`templates/${slug}/${file}`)).map(([file, what]) => `[${file}](${file}) ${what}`).join(', ')}.`,
            stateLine(template),
        ].join('\n\n'),
        foot: `</details>\n\n${[`[BrewPage](${SITE})`, `[Yasna, a personal cloud AI agent](${YASNA})`, '[Licence](../../README.md#licence)'].join(' · ')}`,
    };
}

const region = (name, body = '') => `<!-- gen:${name} -->\n${body}<!-- /gen:${name} -->`;
export const regionRule = (name) => new RegExp(`<!-- gen:${name} -->.*<!-- /gen:${name} -->`, 's');
const NEW_README = `${region('head')}

## What it does

TODO

## Make it yours

TODO

${region('use')}

${region('state')}

TODO

${region('foot')}
`;

function fill(path, text, parts) {
    for (const [name, body] of Object.entries(parts)) {
        const old = regionRule(name);
        if (!old.test(text)) throw new Error(`${path}: no <!-- gen:${name} --> region`);
        text = text.replace(old, () => region(name, `${body}\n`));
    }
    return text;
}

function rootHead(all) {
    const line = `${all.length} ready web pages, one HTML file each: games, forms, polls and planners.`;
    const picture = motion('', hero('all', ''), hero('all', '-still'), 520, `BrewPage templates: ${line}`);
    return opening(`${SITE}/templates`, picture, 'BrewPage templates', line, [
        ['Try them live', `${SITE}/templates`], ['Use one in a minute', '#use-one-in-a-minute'], ['All templates', '#templates'], ['For AI agents: llms.txt', 'llms.txt'],
    ]);
}

const inMain = (slug) => `templates/${slug}/README.md`;
const gallery = (all) => cards(all.filter(({ slug }) => has(`media/${slug}.gif`)), '', inMain);

const groupTables = (all) => GROUPS.map((group) => [
    `### ${group}`, '', '| Template | Tags | Live page |', '|---|---|---|',
    ...all.filter((template) => template.group === group).map(({ slug, name, tags }) => `| [${name}](${inMain(slug)}) | ${tags} | [Open](${live(slug)}) |`),
].join('\n')).join('\n\n');

const llms = (all) => `# BrewPage templates

> Single-file HTML pages (games, forms, polls, planners) that can save what visitors enter on BrewPage.

Read first:
- How to publish: ${SITE}/llms.txt
- How a page saves what visitors enter: ${SITE}/llms-page-data.txt
- Server code, only for templates with a "Server code" address below: ${SITE}/llms-lambda.txt

To publish a template, send its source as "content" and the JSON of its <script id="bp-template-state"> block, if it has one, as "state".

Licence: ${LICENCE} Full terms in ${REPO}/blob/main/LICENSE and our extra permission in ${REPO}/blob/main/NOTICE

## Templates

${all.map(({ slug, name, line, lambda }) => `- ${name}: ${line} Page: ${live(slug)} Source: ${raw(slug)}/index.html README: ${raw(slug)}/README.md${lambda ? ` Server code: ${raw(slug)}/lambda.js` : ''}`).join('\n')}
`;

// Generated files that differ from the disk, as [path, new text]; no slugs = all templates, README.md and llms.txt.
export function stale(slugs = []) {
    const all = rows().map(facts);
    const unknown = slugs.filter((slug) => !all.some((template) => template.slug === slug));
    if (unknown.length) throw new Error(`unknown template: ${unknown.join(', ')}`);
    const files = all.filter(({ slug }) => !slugs.length || slugs.includes(slug)).flatMap((template) => {
        const page = `templates/${template.slug}/index.html`, readme = `templates/${template.slug}/README.md`;
        return [
            [page, fill(page, read(page), { links: footer(template) })],
            [readme, fill(readme, has(readme) ? read(readme) : NEW_README, readmeParts(template))],
        ];
    });
    if (!slugs.length) {
        const parts = { head: rootHead(all), gallery: gallery(all), yasna: yasnaPart('quiz'), groups: groupTables(all) };
        files.push(['README.md', fill('README.md', read('README.md'), parts)], ['llms.txt', llms(all)]);
    }
    return files.filter(([path, text]) => !has(path) || read(path) !== text);
}

if (import.meta.main) {
    const changed = stale(process.argv.slice(2));
    for (const [path, text] of changed) writeFileSync(join(ROOT, path), text);
    console.log(changed.length ? `docs: written: ${changed.map(([path]) => path).join(', ')}` : 'docs: up to date');
}
