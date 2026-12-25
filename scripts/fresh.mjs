// Compares every pinned version with its registry; needs the network and never passes without it.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, has, read } from './docs.mjs';

// A held version covers itself only: { name, version, reason, date }.
const HELD = [];

async function json(url) {
    const answer = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!answer.ok) throw new Error(`cannot read ${url}: HTTP ${answer.status}`);
    return answer.json();
}

const npm = async (name) => (await json(`https://registry.npmjs.org/${name}/latest`)).version;

// The release page redirects to its tag: the API's fact without its anonymous quota. Anything else throws.
async function release(repository) {
    const url = `https://github.com/${repository}/releases/latest`;
    const answer = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
    const tags = `https://github.com/${repository}/releases/tag/`;
    const target = answer.headers.get('location') ?? '';
    if (answer.status !== 302 || !target.startsWith(tags) || target === tags) throw new Error(`cannot read ${url}: HTTP ${answer.status} ${target}`);
    return decodeURIComponent(target.slice(tags.length));
}

// Every pinned version as [name, used, latest]. Chromium has no row: each Playwright version brings its own.
async function versions() {
    const found = [];
    const { dependencies, devDependencies } = JSON.parse(read('package.json'));
    for (const [name, used] of Object.entries({ ...dependencies, ...devDependencies })) {
        found.push([name, used, await npm(name)]);
    }
    const node = (await json('https://nodejs.org/dist/index.json')).find((release) => release.lts);
    found.push(['node', read('.node-version').trim(), node.version.slice(1)]);

    const workflow = read('.github/workflows/check.yml');
    for (const [, action, used] of workflow.matchAll(/\buses: *(\S+)@(\S+)/g)) {
        found.push([action, used, await release(action)]);
    }
    const images = await json('https://api.github.com/repos/actions/runner-images/contents/images/ubuntu');
    const readmes = images.map(({ name }) => name.match(/^Ubuntu(\d\d)(\d\d)-Readme\.md$/)).filter(Boolean);
    found.push(['ubuntu runner', workflow.match(/runs-on: *ubuntu-(\S+)/)[1], readmes.map(([, year, month]) => `${year}.${month}`).sort().at(-1)]);

    const sources = readdirSync(join(ROOT, 'templates')).map((slug) => `templates/${slug}/index.html`).filter(has).map(read).join('\n');
    const three = new Set([...sources.matchAll(/\/vendor\/three\/([\d.]+)\//g)].map(([, used]) => used));
    for (const used of three) found.push(['three', used, await npm('three')]);
    return found;
}

let outdated = 0;
for (const [name, used, latest] of await versions()) {
    if (used === latest) continue;
    const held = HELD.find((entry) => entry.name === name && entry.version === used);
    if (held) console.log(`fresh: ${name} held at ${used}, latest ${latest}: ${held.reason} (${held.date})`);
    else { outdated += 1; console.error(`fresh: ${name} ${used} is behind ${latest}`); }
}
console.log(outdated ? `fresh: ${outdated} outdated` : 'fresh: ok');
process.exitCode = outdated ? 1 : 0;
