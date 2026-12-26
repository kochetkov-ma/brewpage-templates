// Repository rules, offline. `ready [<slug>...]` only reads files and prints the templates that are not ready.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { Script } from 'node:vm';
import { GROUPS, HERO, REPO, ROOT, has, hasHero, hero, read, regionRule, rows, stale } from './docs.mjs';

// The generated footer is left out: new links alone keep the manual status. Both commands compare it with docs.mjs.
export function sourceHash(dir) {
    const hash = createHash('sha256');
    for (const name of ['index.html', 'lambda.js', 'demo.json']) {
        const path = join(dir, name);
        if (!existsSync(path)) continue;
        const text = readFileSync(path, 'latin1'); // one character a byte
        const own = name === 'index.html' ? text.replace(regionRule('links'), '') : text;
        hash.update(`${name}\n${own.length}\n`).update(own, 'latin1');
    }
    return hash.digest('hex');
}

// scenario.md cut before the rows of its Steps table, each row as its cells (`\|` is text, not a border).
// Undefined = wrong form: after the first "## Steps" come only rows of exactly `| # | Do | Expect | Seen |`.
export function cutSteps(text) {
    const at = text.search(/^## Steps$/m);
    const [table] = text.slice(at).match(/^## Steps\n+\| # \| Do \| Expect \| Seen \|\n[-| ]+\n/) ?? [];
    if (!table) return undefined;
    const rows = text.slice(at + table.length).trimEnd().split('\n').map((row) => row.split(/(?<!\\)\|/));
    const fits = rows.every((cells) => cells.length === 6 && !cells[0].trim() && !cells[5].trim());
    return fits ? { head: text.slice(0, at + table.length), rows } : undefined;
}

// A comment, `&nbsp;` or a lone sign in "Seen" is no answer.
const isOpen = (cells) => !/\w/.test(cells[4].replace(/<!--.*?-->|&\w+;/g, ''));

function scenarioErrors(slug) {
    const file = `templates/${slug}/scenario.md`;
    if (!has(file)) return ['no scenario.md'];
    const text = read(file);
    const [, hash, manual] = text.match(/^---\nsource_sha256: ([0-9a-f]{64})\nmanual: (todo|passed)\n---\n/) ?? [];
    const steps = cutSteps(text);
    if (!hash || !steps || !/^## Setup$/m.test(steps.head)) return ['scenario.md: wrong form'];
    const errors = [];
    if (!has(`templates/${slug}/scenario.spec.js`)) errors.push('no scenario.spec.js');
    if (hash !== sourceHash(join(ROOT, 'templates', slug))) errors.push('source changed after the last green test run');
    if (manual !== 'passed') errors.push('manual scenario is not passed');
    else if (steps.rows.some(isOpen)) errors.push('passed, but a "Seen" cell is empty');
    return errors;
}

const ALLOWED_PATHS = [
    /^(README\.md|LICENSE|NOTICE|llms\.txt|templates\.json|package\.json|package-lock\.json|\.node-version|\.gitignore|\.gitattributes|playwright\.config\.js)$/,
    /^(\.github\/workflows\/check\.yml|scripts\/(check|docs|fresh)\.mjs|tests\/(fixtures|run)\.js)$/,
    /^media\/([a-z0-9-]+\.(gif|webp)|hero\/[a-z0-9-]+\.webp)$/,
    /^templates\/[a-z0-9-]+\/(index\.html|lambda\.js|demo\.json|README\.md|scenario\.md|scenario\.spec\.js)$/,
];

function git(...args) {
    return execFileSync('git', ['-C', ROOT, ...args], { encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter(Boolean);
}

function pathErrors(tree) {
    if (git('rev-parse', '--is-shallow-repository')[0] === 'true') throw new Error('shallow clone: fetch the full history');
    const history = git('log', '--all', '-m', '--name-only', '--format=');
    return [...new Set([...tree, ...history])].filter((path) => !ALLOWED_PATHS.some((rule) => rule.test(path)))
        .map((path) => `${path}: not a file of this repository`);
}

const FORBIDDEN_TEXT = [
    ['home directory path', /\/(Users|home)\/[\w.-]+\/|[A-Z]:\\Users\\/],
    ['key-shaped string', /\b(AKIA|AIza|gh[a-z]_|github_pat_|sk-|xox[a-z]-|\d{8,10}:AA|eyJ)[\w-]{16,}|PRIVATE KEY-{5}/],
    ['letter outside the Latin script', /(?![\p{Script=Latin}λ])\p{L}/u],
];

function textErrors(file) {
    const text = read(file);
    const rules = file.endsWith('.spec.js') ? [...FORBIDDEN_TEXT, ['skipped, "only" or expected-to-fail test', /[.'"](skip|only|fixme|fail)['"\]]*\s*\(/]] : FORBIDDEN_TEXT;
    return rules.map(([what, rule]) => [what, text.search(rule)]).filter(([, at]) => at >= 0)
        .map(([what, at]) => `${file}:${text.slice(0, at).split('\n').length}: ${what}`);
}

const FRAMED = '<script>if (self !== top) document.documentElement.classList.add("framed");</script>';
const SDK = '<script src="https://brewpage.app/js/state.js">';
// What BrewPage's page data script uses on `window`.
const BROWSER_NAMES = ['open', 'close', 'fetch', 'setTimeout', 'clearTimeout', 'addEventListener', 'removeEventListener', 'getComputedStyle',
    'history', 'location', 'parent', 'top', 'localStorage', 'sessionStorage', 'crypto', 'navigator', 'document', 'console',
    'innerWidth', 'innerHeight', 'scrollY', 'ResizeObserver', 'CSSStyleSheet'];

const compiles = (code) => { try { return Boolean(new Script(code)); } catch { return false; } };

// A top-level `function` or `var` replaces the name on `window`: it compiles behind `var name`, but not behind `let name`.
const nameErrors = (code) => BROWSER_NAMES.filter((name) => !compiles(`let ${name};${code}`) && compiles(`var ${name};${code}`))
    .map((name) => `the page replaces the browser's own "${name}", which BrewPage needs for saving and signing in: give yours another name`);

// One file, nothing loaded from elsewhere: only known addresses, no relative link, one external script.
function sourceErrors(file) {
    const text = read(file);
    const readme = `${REPO}/blob/main/${dirname(file)}/README.md`;
    const known = ['https://brewpage.app', 'https://yasna.bot/en/', readme, `${readme}#make-it-with-yasna`, 'http://www.w3.org/2000/svg'];
    const placeholder = /^https?:\/\/([\w-]+\.)*(example\.com|invalid|test)(\/|$)/;
    const addresses = text.match(/((https?|wss?):|(?<=["'(=]))\/\/[^\s"'<>)`\\]+/gi) ?? [];
    const errors = addresses.filter((url) => !known.includes(url) && !url.startsWith('https://brewpage.app/') && !placeholder.test(url))
        .map((url) => `address not allowed: ${url}`);
    if (file.endsWith('index.html')) {
        for (const [, link] of text.matchAll(/<[a-z][^<>]*?\s(?:href|src|action|poster)\s*=\s*["']([^"']*)["']/gi)) {
            if (!/^(#|data:|https:\/\/|\$\{|$)/.test(link)) errors.push(`relative link: ${link}`);
            if (placeholder.test(link)) errors.push(`example address in a real link: ${link}`);
        }
        for (const [tag] of text.matchAll(/<script\b[^>]*\ssrc=[^>]*>/gi)) {
            if (tag !== SDK) errors.push(`script not allowed: ${tag}`);
        }
        for (const [, code] of text.matchAll(/<script\b(?![^>]*\s(?:src|type)=)[^>]*>(.*?)<\/script>/gs)) errors.push(...nameErrors(code));
        if (!text.startsWith(FRAMED, text.search(/<script\b|<style\b/i))) errors.push('the first script must be the framed line, before any style');
    }
    return errors.map((error) => `${file}: ${error}`);
}

// Walks the blocks of a GIF: size of a colour table, then extensions (0x21) and pictures up to the end mark (0x3b).
function gifFacts(bytes) {
    const colours = (flags) => (flags & 0x80 ? 3 * 2 ** ((flags & 7) + 1) : 0);
    const facts = { width: bytes.readUInt16LE(6), seconds: 0, comment: false };
    let at = 13 + colours(bytes[10]);
    while (at < bytes.length && bytes[at] !== 0x3b) {
        if (bytes[at] === 0x21) {
            if (bytes[at + 1] === 0xf9) facts.seconds += bytes.readUInt16LE(at + 4) / 100;
            if (bytes[at + 1] === 0xfe) facts.comment = true;
            at += 2;
        } else {
            at += 11 + colours(bytes[at + 9]);
        }
        while (bytes[at]) at += bytes[at] + 1;
        at += 1;
    }
    return facts;
}

// A WebP starts with one of two headers: VP8X carries size and animation flag, the plain lossy one only the size.
function webpFacts(bytes) {
    const kind = bytes.toString('latin1', 12, 16);
    if (kind === 'VP8X') return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1, animated: Boolean(bytes[20] & 2) };
    if (kind === 'VP8 ') return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff, animated: false };
    return { width: 0, height: 0, animated: false };
}

const HERO_LIMITS = {
    '': { size: 900, width: 1200, height: 750, animated: true },
    '-still': { size: 80, width: 1200, height: 750, animated: false },
    '-card': { size: 40, width: 400, height: 250, animated: false },
};

function heroErrors(files) {
    const slugs = rows().map(({ slug }) => slug);
    // `all` is the picture of the main README: no card.
    const known = new Map([...slugs.flatMap((slug) => HERO.map((kind) => [hero(slug, kind), kind])), ...['', '-still'].map((kind) => [hero('all', kind), kind])]);
    const errors = slugs.filter((slug) => !hasHero(slug) && HERO.some((kind) => has(hero(slug, kind)))).map((slug) => `media/hero: ${slug} needs all three files`);
    for (const file of files) {
        const limit = HERO_LIMITS[known.get(file)];
        if (!limit) { errors.push(`${file}: no template of that name`); continue; }
        const bytes = readFileSync(join(ROOT, file)), { width, height, animated } = webpFacts(bytes);
        const report = (wrong, text) => { if (wrong) errors.push(`${file}: ${text}`); };
        report(bytes.includes('EXIF') || bytes.includes('XMP '), 'holds EXIF or XMP');
        report(bytes.length > limit.size * 1024, `over ${limit.size} KB`);
        report(width !== limit.width || height !== limit.height, `must be ${limit.width}x${limit.height}`);
        report(animated !== limit.animated, limit.animated ? 'is not animated' : 'must not be animated');
    }
    return errors;
}

function mediaErrors(files) {
    const errors = [];
    let total = 0;
    for (const file of files) {
        const bytes = readFileSync(join(ROOT, file));
        const report = (wrong, text) => { if (wrong) errors.push(`${file}: ${text}`); };
        report(bytes.includes('EXIF') || bytes.includes('XMP '), 'holds EXIF or XMP');
        const drawing = /^media\/pipeline-/.test(file);
        if (file.endsWith('.webp')) {
            report(!drawing && bytes.length > 60 * 1024, 'over 60 KB');
            continue;
        }
        const limit = drawing ? { size: 900, seconds: 10, width: 960 } : { size: 700, seconds: 8, width: 480 };
        const { width, seconds, comment } = gifFacts(bytes);
        report(comment, 'holds a comment');
        report(bytes.length > limit.size * 1024, `over ${limit.size} KB`);
        report(seconds > limit.seconds, `longer than ${limit.seconds} s`);
        report(width !== limit.width, `width must be ${limit.width} px`);
        if (!drawing) total += bytes.length;
    }
    if (total > 8.5 * 1024 * 1024) errors.push('media: template GIFs are over 8.5 MB together');
    return errors;
}

function versionErrors() {
    const errors = [];
    const { dependencies, devDependencies } = JSON.parse(read('package.json'));
    const { packages } = JSON.parse(read('package-lock.json'));
    for (const [name, version] of Object.entries({ ...dependencies, ...devDependencies })) {
        if (!/^\d+\.\d+\.\d+$/.test(version)) errors.push(`package.json: ${name} needs an exact version`);
        const locked = packages[`node_modules/${name}`]?.version;
        if (locked !== version) errors.push(`package-lock.json: ${name} is ${locked ?? 'missing'}, package.json says ${version}`);
    }
    for (const [name, { resolved }] of Object.entries(packages)) {
        if (resolved && !resolved.startsWith('https://registry.npmjs.org/')) errors.push(`package-lock.json: ${name} is not from the npm registry`);
    }
    if (!/^\d+\.\d+\.\d+\n$/.test(read('.node-version'))) errors.push('.node-version: needs an exact version');
    const workflow = read('.github/workflows/check.yml');
    for (const [, action] of workflow.matchAll(/\buses: *(\S+)/g)) {
        if (!/@v\d+\.\d+\.\d+$/.test(action)) errors.push(`check.yml: ${action} needs an exact version tag`);
    }
    if (/runs-on:.*latest/.test(workflow)) errors.push('check.yml: the runner image needs an exact name');
    return errors;
}

// Links to files, folders and headings of this repository, also by their address on GitHub; pictures must be in Git.
function linkErrors(file, tracked) {
    const errors = [];
    const text = read(file).replace(/^```[^]*?^```/gm, '');
    for (const [, markdown, html] of text.matchAll(/\]\(([^)\s]+)|(?:href|src|srcset)="([^"]+)"/g)) {
        const link = (markdown ?? html).replace(new RegExp(`^${REPO}/(tree|blob)/main/`), '/');
        if (/^[a-z]+:/.test(link)) continue;
        const [path, anchor] = link.split('#');
        const target = path ? normalize(path[0] === '/' ? path.slice(1) : join(dirname(file), path)) : file;
        const page = target.endsWith('.md') ? target : `${target}/README.md`;
        if (!has(target)) errors.push(`${file}: broken link ${link}`);
        else if (/\.(webp|gif|png|jpe?g|svg)$/.test(target) && !tracked.has(target)) errors.push(`${file}: picture not in Git ${link}`);
        else if (anchor && !(has(page) && anchors(page).includes(anchor))) errors.push(`${file}: no heading for #${anchor}`);
    }
    return errors;
}

// The anchors GitHub gives to the headings of a Markdown file.
const anchors = (file) => [...read(file).matchAll(/^#+ +(.+)$/gm)]
    .map(([, heading]) => heading.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replaceAll(' ', '-'));

function catalogueErrors(folders) {
    const all = rows();
    const slugs = all.map((row) => row.slug);
    const errors = folders.filter((slug) => !slugs.includes(slug)).map((slug) => `no row for ${slug}`);
    all.forEach((row, i) => {
        if (!has(`templates/${row.slug}/index.html`) || slugs.indexOf(row.slug) !== i) errors.push(`${row.slug} has no index.html or is listed twice`);
        const shape = Object.keys(row).join() === 'slug,name,group,tags,line' && GROUPS.includes(row.group);
        if (!shape || row.line.length > 90) errors.push(`${row.slug}: wrong fields, group, or line over 90 characters`);
    });
    return errors.map((error) => `templates.json: ${error}`);
}

function readmeErrors(file) {
    const text = read(file);
    const between = (from, to) => text.split(from)[1]?.split(to)[0].trim().split('\n');
    const what = between('\n## What it does\n', '\n## Make it yours\n'), ideas = between('\n## Make it yours\n', '\n<!-- gen:use -->');
    const technical = between('<!-- /gen:state -->', '<!-- gen:foot -->');
    const errors = [];
    if (!what || !ideas || !technical) return [`${file}: a part is missing or in another order`];
    if (what.length > 6 || technical.length > 32) errors.push(`${file}: "What it does" over 6 lines or the technical part over 32`);
    if (ideas.length < 2 || ideas.length > 3 || ideas.some((line) => !/^- .{20,140}$/.test(line))) errors.push(`${file}: "Make it yours" needs 2 or 3 ideas, one line each`);
    if (/^TODO$/m.test(text)) errors.push(`${file}: a hand-written part is still TODO`);
    return errors;
}

function checkAll(folders) {
    const tree = git('ls-files', '--cached', '--others', '--exclude-standard');
    const tracked = new Set(git('ls-files', '--cached'));
    const files = (rule) => tree.filter((file) => rule.test(file) && has(file));
    const catalogue = catalogueErrors(folders);
    return [
        ...pathErrors(tree),
        ...files(/^(?!media\/)/).flatMap(textErrors),
        ...mediaErrors(files(/^media\/[^/]+$/)),
        ...heroErrors(files(/^media\/hero\//)),
        ...versionErrors(),
        ...catalogue,
        // Apart from `catalogue`: a missing picture must not hide stale generated parts.
        ...rows().filter(({ slug }) => !has(`media/${slug}.webp`)).map(({ slug }) => `templates.json: ${slug} has no media/${slug}.webp`),
        ...files(/\/(index\.html|lambda\.js)$/).flatMap(sourceErrors),
        ...folders.flatMap((slug) => scenarioErrors(slug).map((error) => `templates/${slug}: ${error}`)),
        ...(catalogue.length ? [] : stale()).map(([path]) => `${path}: generated part is stale, run node scripts/docs.mjs`),
        ...files(/^templates\/.*\/README\.md$/).flatMap(readmeErrors),
        ...files(/README\.md$/).flatMap((file) => linkErrors(file, tracked)),
    ];
}

if (import.meta.main) {
    const [command, ...slugs] = process.argv.slice(2);
    const folders = readdirSync(join(ROOT, 'templates'), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
    if (command === 'ready') {
        for (const slug of slugs.length ? slugs : folders) {
            const errors = scenarioErrors(slug);
            if (stale([slug]).some(([path]) => path.endsWith('/index.html'))) errors.push('footer is not the generated one');
            if (!errors.length) continue;
            console.log(slug);
            console.error(`${slug}: ${errors.join('; ')}`);
            process.exitCode = 1;
        }
    } else {
        const errors = checkAll(folders);
        for (const error of errors) console.error(error);
        const plain = rows().map(({ slug }) => slug).filter((slug) => !hasHero(slug));
        if (plain.length) console.log(`note: no hero yet, the README shows the 480 px picture: ${plain.join(', ')}`);
        console.log(errors.length ? `check: ${errors.length} problem(s)` : 'check: ok');
        process.exitCode = errors.length ? 1 : 0;
    }
}
