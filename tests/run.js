// npm test = every template with a spec, npm test -- <slug> [<slug>...] = exactly these.
// Green on changed bytes: scenario.md gets the new hash and its manual steps are open again. Anything else writes nothing.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cutSteps, sourceHash } from '../scripts/check.mjs';

const ROOT = join(import.meta.dirname, '..');
const folder = (slug) => join(ROOT, 'templates', slug);
const spec = (slug) => join(folder(slug), 'scenario.spec.js');

function stop(message) {
    console.error(message);
    process.exit(1);
}

function record(slug, hash) {
    if (sourceHash(folder(slug)) !== hash) stop(`${slug}: nothing recorded, it changed during the run`);
    const file = join(folder(slug), 'scenario.md');
    if (!existsSync(file)) return console.log(`${slug}: green, no scenario.md to record it in`);
    const text = readFileSync(file, 'utf8');
    if (text.includes(`\nsource_sha256: ${hash}\n`)) return;
    const steps = cutSteps(text);
    if (!steps) stop(`${slug}: nothing recorded, the Steps in scenario.md have a wrong form`);
    const head = steps.head.replace(/^source_sha256:.*/m, `source_sha256: ${hash}`).replace(/^manual:.*/m, 'manual: todo');
    writeFileSync(file, `${head}${steps.rows.map((cells) => cells.with(4, ' ').join('|')).join('\n')}\n`);
    console.log(`${slug}: green on new bytes, walk the manual steps in templates/${slug}/scenario.md again`);
}

const named = process.argv.slice(2);
const slugs = named.length ? named : readdirSync(join(ROOT, 'templates')).filter((slug) => existsSync(spec(slug)));
const missing = slugs.filter((slug) => !existsSync(spec(slug)));
if (missing.length) stop(`no such template or no scenario.spec.js: ${missing.join(', ')}`);

// An own output folder, so runs side by side share nothing.
const output = mkdtempSync(join(tmpdir(), 'brewpage-templates-'));
const before = slugs.map((slug) => sourceHash(folder(slug)));
const cli = join(ROOT, 'node_modules', '@playwright', 'test', 'cli.js');
const files = slugs.map((slug) => `/${slug}/scenario.spec.js`);
const report = join(output, 'report.json');
const { status } = spawnSync(process.execPath, [cli, 'test', '--forbid-only', '--reporter=list,json', `--output=${output}`, ...files], {
    cwd: ROOT, stdio: 'inherit', env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_FILE: report },
});
if (status !== 0) stop(`red, nothing recorded; pictures of the failures: ${output}`);
const { suites, stats } = JSON.parse(readFileSync(report, 'utf8'));
const idle = slugs.filter((slug) => !suites.some((suite) => suite.file === `${slug}/scenario.spec.js`));
if (idle.length || stats.skipped) stop(`nothing recorded: ${stats.skipped} skipped, no test in: ${idle.join(', ') || 'none'}`);
slugs.forEach((slug, i) => record(slug, before[i]));
rmSync(output, { recursive: true, force: true });
