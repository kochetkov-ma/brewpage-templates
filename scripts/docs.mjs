// Writes template footers, generated README parts, the gallery and llms.txt: docs.mjs [<slug>...] [--check]
// --check writes nothing and fails when a generated part is stale.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const ROOT = join(import.meta.dirname, '..');
export const REPO = 'https://github.com/kochetkov-ma/brewpage-templates';
const RAW = 'https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main';
const SITE = 'https://brewpage.app';
const YASNA = 'https://yasna.bot/en/';
export const GROUPS = ['Games', 'Learn and pick', 'Forms and votes', 'Events and groups', 'Planners', 'Pages'];
const GITHUB_MARK = 'M12 .5C5.73.5.66 5.58.66 11.84c0 4.95 3.21 9.15 7.67 10.63.56.1.77-.24.77-.54 0-.27-.01-.97-.02-1.9-3.12.68-3.78-1.5-3.78-1.5-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.68.08-.68 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.63 1.22 3.28.94.1-.73.39-1.22.71-1.5-2.49-.28-5.11-1.25-5.11-5.54 0-1.22.44-2.22 1.15-3.01-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.08 1.15.89-.25 1.85-.37 2.8-.38.95.01 1.91.13 2.8.38 2.14-1.45 3.08-1.15 3.08-1.15.61 1.54.22 2.68.11 2.96.71.79 1.15 1.79 1.15 3.01 0 4.3-2.62 5.25-5.12 5.53.4.35.76 1.02.76 2.07 0 1.49-.01 2.7-.01 3.07 0 .3.2.65.78.54 4.45-1.49 7.66-5.69 7.66-10.63C23.34 5.58 18.26.5 12 .5z';
const FOOTER_CSS = `#bp-links { margin: 0 -.3rem; font-size: .75rem; }
#bp-links a { display: inline-flex; align-items: center; gap: .4em; min-height: 24px; margin-inline: .3rem; padding: 0; vertical-align: top; color: inherit; }
#bp-links svg { width: 1.2em; height: 1.2em; fill: currentColor; }`;

export const has = (path) => existsSync(join(ROOT, path));
export const read = (path) => readFileSync(join(ROOT, path), 'utf8');
export const rows = () => JSON.parse(read('templates.json'));
export const hasFooter = (slug) => read(`templates/${slug}/index.html`).includes('id="bp-links"');
const escapeHtml = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// A row of templates.json plus what its source says: lists of saved data, server code, tags, the next two of its group.
function facts(row, index, all) {
    const source = read(`templates/${row.slug}/index.html`);
    const settings = source.match(/<script type="application\/json" id="bp-template-state">(.*?)<\/script>/s);
    const lists = Object.entries(settings ? JSON.parse(settings[1]).collections : {});
    const lambda = has(`templates/${row.slug}/lambda.js`);
    const tags = new Set([...row.tags, ...lists.map(([, list]) => list.mode)]);
    if (lists.some(([, list]) => list.files)) tags.add('files');
    if (lambda) tags.add('server-code');
    if (!lists.length) tags.add('no-data');
    const group = all.filter((other) => other.group === row.group);
    const next = (step) => group[(group.indexOf(row) + step) % group.length];
    return { ...row, source, lists, lambda, tags: [...tags].join(', '), neighbours: [next(1), next(2)] };
}

function footer({ slug, name, neighbours }) {
    const folder = `${REPO}/tree/main/templates/${slug}`;
    const link = (href, text, rel = 'noopener') => `<a href="${href}" target="_blank" rel="${rel}">${text}</a>`;
    const outside = (href, text) => link(href, text, 'noopener nofollow');
    return `<!-- gen:links -->
<style>
${FOOTER_CSS}
</style>
<nav id="bp-links" aria-label="About this template">
${link(`${SITE}/templates/${slug}`, `BrewPage template: ${escapeHtml(name)}`)}
${neighbours.map((other) => link(`${SITE}/templates/${other.slug}`, escapeHtml(other.name))).join(' ')} ${link(`${SITE}/templates`, 'All templates')}
${outside(folder, `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${GITHUB_MARK}"/></svg>Code on GitHub`)}
${outside(`${folder}#make-it-with-yasna`, 'Make one with a Yasna prompt')} ${outside(YASNA, 'Yasna, a personal cloud AI agent')}
</nav>
<!-- /gen:links -->`;
}

// The first run also drops the old template sentence; the privacy line stays.
function withFooter(template) {
    const { slug, source } = template;
    if (source.includes('<!-- gen:links -->')) return source.replace(/<!-- gen:links -->.*<!-- \/gen:links -->/s, () => footer(template));
    if (!source.includes('</footer>')) throw new Error(`templates/${slug}/index.html: no <footer>`);
    return source
        .replace(/ ?Made with a BrewPage template.*?<\/a>/, '')
        .replace(/\n *<p(?: id="about")?><\/p>/, '')
        .replace('href="#about"', 'href="#bp-links"')
        .replace(/ *<\/footer>/, () => `${footer(template)}\n</footer>`);
}

// The GIF, for reduced motion its still; without a GIF the still; without both nothing.
function picture({ slug, name }, base, width) {
    const image = (type) => `<img src="${base}media/${slug}.${type}" width="${width}" alt="${escapeHtml(name)}">`;
    if (!has(`media/${slug}.webp`)) return '';
    if (!has(`media/${slug}.gif`)) return image('webp');
    return `<picture><source media="(prefers-reduced-motion: reduce)" srcset="${base}media/${slug}.webp">${image('gif')}</picture>`;
}

function prompts({ slug, lists, lambda }) {
    const raw = `${RAW}/templates/${slug}`;
    const saves = lists.length > 0;
    const send = 'Send the HTML as the page content.'
        + (saves ? ' Also send the JSON inside its <script id="bp-template-state"> block as "state".' : '')
        + (lambda ? ` Also send the server code from ${raw}/lambda.js as "lambda" (it needs a free BrewPage profile).` : '')
        + ' Give me the link, and give the owner token to me only.';
    const api = `Read ${SITE}/llms.txt to learn how to publish.`;
    const keep = saves ? 'Keep the list names, keys and the owner block.' : 'Keep the layout and the footer.';
    return [
        ['Take it as it is', `Publish this page on BrewPage without changing it: ${raw}/index.html. ${api} ${send}`],
        ['Make my copy', `Make my own page starting from this file: ${raw}/index.html. Ask me for my content first, then put it into the page. ${keep} ${api} ${send}`],
        ['Improve it', `Make one change to this page: ${raw}/index.html. The change I want: [describe it]. Change nothing else. ${keep} ${api} ${send}`],
        ['Work with my page', `Update my published BrewPage page in place: [paste its link]. It was made from ${raw}/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. ${api} Update that same page, do not publish a new one. ${keep}${saves ? ' Do not delete saved entries.' : ''}`],
    ];
}

function stateLine({ lists }) {
    if (!lists.length) return 'State: none, the page saves nothing.';
    const describe = ([name, list]) => [
        `\`${name}\` ${list.mode}`, list.write && `write ${list.write}`,
        list.maxDocsPerVisitor && `${list.maxDocsPerVisitor} per visitor`, list.files && 'files',
        ...Object.entries(list.choices ?? {}).map(([key, values]) => `${key}: ${values.join('/')}`),
    ].filter(Boolean).join(', ');
    return `State: ${lists.map(describe).join('; ')}. Saving works only on a page published on BrewPage.`;
}

const copyBlock = (text) => `\`\`\`text\n${text}\n\`\`\``;

function yasnaPart(slug) {
    const prompt = `Make me a page like this BrewPage template: ${SITE}/templates/${slug}. Ask me what to change, then publish it and give me the link.`;
    return ['## Make it with Yasna', `Copy this prompt and send it to [Yasna](${YASNA}), a personal cloud AI agent.`, copyBlock(prompt)].join('\n\n');
}

function readmeParts(template) {
    const { slug, name, line, tags, neighbours } = template;
    return {
        head: [
            `# ${name}`, line, `Tags: ${tags}`, picture(template, '../../', 480), `[Open](${SITE}/templates/${slug}) · [Code](index.html)`,
        ].filter(Boolean).join('\n\n'),
        use: [
            '## Prompts', 'Copy one into your AI agent.',
            ...prompts(template).map(([title, text]) => `**${title}**\n${copyBlock(text)}`),
            yasnaPart(slug),
        ].join('\n\n'),
        state: stateLine(template),
        foot: [
            `[BrewPage](${SITE})`, ...neighbours.map((other) => `[${other.name}](../${other.slug}/README.md)`),
            `[Yasna, a personal cloud AI agent](${YASNA})`, '[Licence](../../LICENSE)',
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
    const card = (template) => {
        const live = `${SITE}/templates/${template.slug}`;
        return `<a href="${live}">${picture(template, '', 220)}</a><br>\n<b>${escapeHtml(template.name)}</b><br><a href="${live}">Live</a> · <a href="templates/${template.slug}">Code</a>`;
    };
    const cells = columns.map((column) => column.sort(byList)).sort(([a], [b]) => byList(a, b))
        .map((column) => `<td width="33%" align="center" valign="top">\n${column.map(card).join('\n<br><br>\n')}\n</td>`);
    return `<table><tr>\n${cells.join('\n')}\n</tr></table>`;
}

const groupTables = (all) => GROUPS.map((group) => [
    `### ${group}`, '', '| Template | Tags | Live | Code |', '|---|---|---|---|',
    ...all.filter((template) => template.group === group).map(({ slug, name, tags }) =>
        `| ${name} | ${tags} | [Live](${SITE}/templates/${slug}) | [Code](templates/${slug}) |`),
].join('\n')).join('\n\n');

const llms = (all) => `# BrewPage templates

> Single-file HTML pages (games, forms, polls, planners) that can save what visitors enter on BrewPage.

Read these first:
- ${SITE}/llms.txt
- ${SITE}/llms-page-data.txt
- ${SITE}/llms-lambda.txt

## Templates

${all.map(({ slug, name, line }) => `- ${name}: ${line} Page: ${SITE}/templates/${slug} Source: ${RAW}/templates/${slug}/index.html README: ${RAW}/templates/${slug}/README.md`).join('\n')}
`;

// Generated files that differ from the disk, as [path, new text]; `whole` adds README.md and llms.txt.
export function stale(slugs, whole) {
    const all = rows().map(facts);
    const files = slugs.flatMap((slug) => {
        const template = all.find((row) => row.slug === slug);
        if (!template) throw new Error(`unknown template: ${slug}`);
        const readme = `templates/${slug}/README.md`;
        return [
            [`templates/${slug}/index.html`, withFooter(template)],
            [readme, fill(readme, has(readme) ? read(readme) : NEW_README, readmeParts(template))],
        ];
    });
    if (whole) files.push(['README.md', fill('README.md', read('README.md'), { gallery: gallery(all), yasna: yasnaPart('quiz'), groups: groupTables(all) })], ['llms.txt', llms(all)]);
    return files.filter(([path, text]) => !has(path) || read(path) !== text);
}

if (import.meta.main) {
    const check = process.argv.includes('--check');
    const slugs = process.argv.slice(2).filter((arg) => arg !== '--check');
    const changed = stale(slugs.length ? slugs : rows().map((row) => row.slug), !slugs.length);
    if (!check) for (const [path, text] of changed) writeFileSync(join(ROOT, path), text);
    console.log(changed.length ? `docs: ${check ? 'stale' : 'written'}: ${changed.map(([path]) => path).join(', ')}` : 'docs: up to date');
    process.exitCode = check && changed.length ? 1 : 0;
}
