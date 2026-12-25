// Writes template footers, generated README parts, the gallery and llms.txt: docs.mjs [<slug>...] [--check]
// --check writes nothing and fails when a generated part is stale.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const ROOT = join(import.meta.dirname, '..');
export const REPO = 'https://github.com/kochetkov-ma/brewpage-templates';
const SITE = 'https://brewpage.app';
const YASNA = 'https://yasna.bot/en/';
const live = (slug) => `${SITE}/templates/${slug}`;
const raw = (slug) => `https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/${slug}`;
export const GROUPS = ['Games', 'Learn and pick', 'Forms and votes', 'Events and groups', 'Planners', 'Pages'];
const LICENCE = 'Use, change and publish the templates freely, also for business; do not offer them as a template set or a service like BrewPage.';
// Templates whose content stands twice, in the page and in lambda.js.
const TWICE = {
    'riddle-lock': 'The riddle stands in the page and in lambda.js: change it in both, and never put the answer into the page.',
    booking: 'The times stand in the page and in lambda.js: change them in both.',
};
const GITHUB_MARK = 'M12 .5C5.73.5.66 5.58.66 11.84c0 4.95 3.21 9.15 7.67 10.63.56.1.77-.24.77-.54 0-.27-.01-.97-.02-1.9-3.12.68-3.78-1.5-3.78-1.5-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.68.08-.68 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.63 1.22 3.28.94.1-.73.39-1.22.71-1.5-2.49-.28-5.11-1.25-5.11-5.54 0-1.22.44-2.22 1.15-3.01-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.08 1.15.89-.25 1.85-.37 2.8-.38.95.01 1.91.13 2.8.38 2.14-1.45 3.08-1.15 3.08-1.15.61 1.54.22 2.68.11 2.96.71.79 1.15 1.79 1.15 3.01 0 4.3-2.62 5.25-5.12 5.53.4.35.76 1.02.76 2.07 0 1.49-.01 2.7-.01 3.07 0 .3.2.65.78.54 4.45-1.49 7.66-5.69 7.66-10.63C23.34 5.58 18.26.5 12 .5z';

export const has = (path) => existsSync(join(ROOT, path));
export const read = (path) => readFileSync(join(ROOT, path), 'utf8');
export const rows = () => JSON.parse(read('templates.json'));
// The Page data settings a template carries in its source.
export const settings = (slug) => JSON.parse(read(`templates/${slug}/index.html`)
    .match(/<script type="application\/json" id="bp-template-state">(.*?)<\/script>/s)?.[1] ?? '{}');
const escapeHtml = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// A row of templates.json plus what its source says: lists of saved data, server code, tags, the next two of its group.
function facts(row, index, all) {
    const lists = Object.entries(settings(row.slug).collections ?? {});
    const lambda = has(`templates/${row.slug}/lambda.js`);
    const tags = new Set([...row.tags, ...lists.map(([, list]) => list.mode)]);
    if (lists.some(([, list]) => list.files)) tags.add('files');
    if (lambda) tags.add('server-code');
    if (!lists.length) tags.add('no-data');
    const group = all.filter((other) => other.group === row.group);
    const next = (step) => group[(group.indexOf(row) + step) % group.length];
    return { ...row, lists, lambda, tags: [...tags].join(', '), neighbours: [next(1), next(2)] };
}

// Goes between the gen:links marks; a new page needs both at the end of its <footer>.
function footer({ slug, name, neighbours }) {
    const folder = `${REPO}/tree/main/templates/${slug}`;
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
${outside(folder, `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${GITHUB_MARK}"/></svg>Code on GitHub`)}
${outside(`${folder}#make-it-with-yasna`, 'Make one with a Yasna prompt')} ${outside(YASNA, 'Yasna, a personal cloud AI agent')}
</nav>`;
}

// The GIF, for reduced motion its still; without a GIF the still; without both nothing.
function picture({ slug, name }, base, width) {
    const image = (type) => `<img src="${base}media/${slug}.${type}" width="${width}" alt="${escapeHtml(name)}">`;
    if (!has(`media/${slug}.webp`)) return '';
    if (!has(`media/${slug}.gif`)) return image('webp');
    return `<picture><source media="(prefers-reduced-motion: reduce)" srcset="${base}media/${slug}.webp">${image('gif')}</picture>`;
}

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
    const files = TWICE[slug] ? `The file ${page} is its template and ${raw(slug)}/lambda.js is its server code.${both}` : `The file ${page} is its template.`;
    return [
        ['Take it as it is', `Take the page ${page} without changing it. ${publish}`],
        ['Make my copy', `Use ${page} as the start of my own page. Ask me for my content first. ${keep}${both} ${publish}`],
        ['Improve it', `Take the page ${page} and make one change: [describe it]. Change nothing else. ${keep}${both} ${publish}`],
        ['Work with my page', `Update my published BrewPage page [paste its link] in place: [describe the change]. ${files} Read ${SITE}/llms.txt and ask me for the page's private manage link. Start from the page as it is published now. ${keep}${saves ? ' Do not delete saved entries.' : ''} Do not publish a new page.`],
    ];
}

// Numbers in a row as 0-31, other choices as yes/maybe/no.
const span = (values) => (values.every((value, i) => Number(value) === Number(values[0]) + i) ? `${values[0]}-${values.at(-1)}` : values.join('/'));

function stateLine({ lists }) {
    if (!lists.length) return 'State: none, the page saves nothing.';
    const describe = ([name, list]) => [
        `\`${name}\` ${list.mode}`, list.write && `write ${list.write}`,
        list.maxDocsPerVisitor && `${list.maxDocsPerVisitor} per visitor`, list.index && `index ${list.index}`, list.files && 'files',
        ...Object.entries(list.choices ?? {}).map(([key, values]) => `${key}: ${span(values)}`),
    ].filter(Boolean).join(', ');
    return `State: ${lists.map(describe).join('; ')}. Saving works only on a page published on BrewPage.`;
}

const copyBlock = (text) => `\`\`\`text\n${text}\n\`\`\``;

function yasnaPart(slug) {
    const prompt = `Make me a page like this BrewPage template: ${live(slug)}\nAsk me what to change, then publish it and give me the link.`;
    return ['## Make it with Yasna', `Copy this prompt and send it to [Yasna](${YASNA}), a personal cloud AI agent.`, copyBlock(prompt)].join('\n\n');
}

function readmeParts(template) {
    const { slug, name, line, tags, neighbours } = template;
    return {
        head: [
            `# ${name}`, line, `Tags: ${tags}`, picture(template, '../../', 480), `[Open](${live(slug)}) · [Code](index.html)`,
        ].filter(Boolean).join('\n\n'),
        use: [
            '## Prompts', 'Copy one into your AI agent.',
            ...prompts(template).map(([title, text]) => `**${title}**\n${copyBlock(text)}`),
            yasnaPart(slug),
        ].join('\n\n'),
        state: stateLine(template),
        foot: [
            `[BrewPage](${SITE})`, ...neighbours.map((other) => `[${other.name}](../${other.slug}/README.md)`),
            `[Yasna, a personal cloud AI agent](${YASNA})`, '[Licence](../../README.md#licence)',
        ].join(' · '),
    };
}

const region = (name, body = '') => `<!-- gen:${name} -->\n${body}<!-- /gen:${name} -->`;
const NEW_README = `${region('head')}

## What it does

TODO

${region('use')}

## For LLMs

${region('state')}

TODO

${region('foot')}
`;

function fill(path, text, parts) {
    for (const [name, body] of Object.entries(parts)) {
        const old = new RegExp(`<!-- gen:${name} -->.*<!-- /gen:${name} -->`, 's');
        if (!old.test(text)) throw new Error(`${path}: no <!-- gen:${name} --> region`);
        text = text.replace(old, () => region(name, `${body}\n`));
    }
    return text;
}

// The moving pictures in three columns of about the same height: the tallest go first, each to the shortest column.
function gallery(all) {
    const moving = all.filter(({ slug }) => has(`media/${slug}.gif`));
    const caption = 170;
    const height = ({ slug }) => readFileSync(join(ROOT, `media/${slug}.gif`)).readUInt16LE(8) + caption;
    const total = (column) => column.reduce((sum, template) => sum + height(template), 0);
    const byList = (a, b) => moving.indexOf(a) - moving.indexOf(b);
    const columns = [[], [], []];
    for (const template of moving.toSorted((a, b) => height(b) - height(a))) {
        columns.reduce((best, other) => (total(other) < total(best) ? other : best)).push(template);
    }
    const card = (template) => `<a href="${live(template.slug)}">${picture(template, '', 220)}</a><br>
<b>${escapeHtml(template.name)}</b><br><a href="${live(template.slug)}">Live</a> · <a href="templates/${template.slug}">Code</a>`;
    const cells = columns.map((column) => column.sort(byList)).sort(([a], [b]) => byList(a, b))
        .map((column) => `<td width="33%" align="center" valign="top">\n${column.map(card).join('\n<br><br>\n')}\n</td>`);
    return `<table><tr>\n${cells.join('\n')}\n</tr></table>`;
}

const groupTables = (all) => GROUPS.map((group) => [
    `### ${group}`, '', '| Live page | Tags | Code |', '|---|---|---|',
    ...all.filter((template) => template.group === group).map(({ slug, name, tags }) =>
        `| [${name}](${live(slug)}) | ${tags} | [Code](templates/${slug}) |`),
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
        const parts = { gallery: gallery(all), yasna: yasnaPart('quiz'), groups: groupTables(all) };
        files.push(['README.md', fill('README.md', read('README.md'), parts)], ['llms.txt', llms(all)]);
    }
    return files.filter(([path, text]) => !has(path) || read(path) !== text);
}

if (import.meta.main) {
    const check = process.argv.includes('--check');
    const changed = stale(process.argv.slice(2).filter((arg) => arg !== '--check'));
    if (!check) for (const [path, text] of changed) writeFileSync(join(ROOT, path), text);
    console.log(changed.length ? `docs: ${check ? 'stale' : 'written'}: ${changed.map(([path]) => path).join(', ')}` : 'docs: up to date');
    process.exitCode = check && changed.length ? 1 : 0;
}
