// Compares every pinned version with its registry; needs the network and never passes without it.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, has, read } from './docs.mjs';

// A held version needs a reason and a date; it covers that exact version only.
const HELD = [
    { name: 'three', version: '0.187.0', reason: 'Lantern Rock moves once the newer build is served', date: '2026-12-24' },
];

async function json(url) {
    const answer = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!answer.ok) throw new Error(`cannot read ${url}: HTTP ${answer.status}`);
    return answer.json();
}

const npm = async (name) => (await json(`https://registry.npmjs.org/${name}/latest`)).version;
const chromium = async (playwright) => (await json(`https://unpkg.com/playwright-core@${playwright}/browsers.json`))
    .browsers.find((browser) => browser.name === 'chromium').browserVersion;

// Every pinned version as [name, used, latest].
async function versions() {
    const found = [];
    for (const [name, used] of Object.entries(JSON.parse(read('package.json')).devDependencies)) {
        const latest = await npm(name);
        found.push([name, used, latest]);
        if (name === '@playwright/test') found.push(['chromium', await chromium(used), await chromium(latest)]);
    }
    const node = (await json('https://nodejs.org/dist/index.json')).find((release) => release.lts);
    found.push(['node', read('.node-version').trim(), node.version.slice(1)]);

    const workflow = read('.github/workflows/check.yml');
    for (const [, action, used] of workflow.matchAll(/\buses: *(\S+)@(\S+)/g)) {
        found.push([action, used, (await json(`https://api.github.com/repos/${action}/releases/latest`)).tag_name]);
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
