import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { createHash } from 'node:crypto';

const plugin = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const script = join(plugin, 'scripts', 'prompt-tracker.mjs');
const example = JSON.parse(readFileSync(join(plugin, 'references', 'prompt-config.example.json'), 'utf8'));
const trackerPath = '.seo/clients/test/aeo/prompt-tracker';

function workspace(t, config = example) {
  const cwd = mkdtempSync(join(tmpdir(), 'seo-tracker-regression-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  writeFileSync(join(cwd, 'config.json'), JSON.stringify(config));
  return cwd;
}

function cli(cwd, args, options = {}) {
  const result = spawnSync(process.execPath, [...(options.nodeArgs ?? []), script, ...args], {
    cwd, encoding: 'utf8',
    env: { ...process.env, DATAFORSEO_LOGIN: '', DATAFORSEO_PASSWORD: '', ...options.env },
  });
  let output;
  try { output = JSON.parse(result.stdout); } catch { output = null; }
  return { ...result, output };
}

function init(cwd) {
  const result = cli(cwd, ['init', 'test', 'config.json']);
  assert.equal(result.status, 0, result.stderr);
  return result;
}

function record(cwd, observedAt, overrides = {}) {
  writeFileSync(join(cwd, 'answer.json'), JSON.stringify({
    observedAt, state: 'observed', answer: 'A suitable workshop tool.',
    citations: [], ...overrides,
  }));
  return cli(cwd, ['record', 'test', example.prompts[0].id, 'claude-ai-us', 'answer.json']);
}

function report(cwd) {
  return cli(cwd, ['report', 'test', '2026-10-26', '2026-11-02']);
}

test('init keeps standalone prompt history excluded from Git and preserves existing ignore rules', t => {
  const cwd = workspace(t);
  writeFileSync(join(cwd, '.gitignore'), 'node_modules/\n');
  init(cwd);
  assert.match(readFileSync(join(cwd, '.gitignore'), 'utf8'), /^node_modules\/\n/);
  const git = spawnSync('git', ['-c', 'init.defaultBranch=main', 'init', '-q'], { cwd });
  assert.equal(git.status, 0);
  const check = spawnSync('git', ['check-ignore', trackerPath + '/config.json'], { cwd, encoding: 'utf8' });
  assert.equal(check.status, 0, 'direct tracker init should ignore its history');
});

test('an invalid calendar date is rejected before saving any observation', t => {
  const cwd = workspace(t);
  init(cwd);
  const result = record(cwd, '2026-02-30T01:00:00Z');
  assert.equal(result.status, 1);
  assert.equal(readdirSync(join(cwd, trackerPath, 'observations')).length, 0);
});

test('unknown or different observed models cannot produce claimed week-over-week changes', t => {
  const cwd = workspace(t);
  init(cwd);
  assert.equal(record(cwd, '2026-10-27T10:00:00Z').status, 0);
  assert.equal(record(cwd, '2026-11-03T10:00:00Z', { answer: 'Northstar Workshop is one option.' }).status, 0);
  const result = report(cwd);
  assert.equal(result.status, 0, result.stderr);
  const change = result.output.results.find(r => r.target.id === 'claude-ai-us').prompts[0];
  assert.equal(change.comparable, false);
  assert.match(change.comparisonReason, /model/i);
  assert.deepEqual(change.changes, []);
  assert.equal(result.output.newerWeekComplete, true);
});

test('visible Markdown brand wording matches aliases despite formatting and whitespace', t => {
  const cwd = workspace(t);
  init(cwd);
  record(cwd, '2026-11-03T10:00:00Z', {
    answer: '**Northstar**\n**Workshop** has scanners. Use [Sample Rival](https://irrelevant.example) for another option.',
    diagnostics: { actualModel: 'test-model' },
  });
  const result = report(cwd).output.results.find(r => r.target.id === 'claude-ai-us').prompts[0].after;
  assert.equal(result.brands[0].mentioned, true);
  assert.equal(result.brands[1].mentioned, true);
});

test('archive corruption is reported with its file and recoverable cause', t => {
  const cwd = workspace(t);
  init(cwd);
  const result = record(cwd, '2026-11-03T10:00:00Z');
  writeFileSync(join(cwd, result.output.record), '{}');
  const corrupted = report(cwd);
  assert.equal(corrupted.status, 1);
  assert.match(corrupted.stderr, /observation|archive/i);
  assert.match(corrupted.stderr, /\.json/);
  assert.doesNotMatch(corrupted.stderr, /Cannot read properties/);
});

test('invalid input JSON does not echo source contents into an error', t => {
  const cwd = workspace(t);
  const marker = 'PRIVATE_SOURCE_TOKEN_284';
  writeFileSync(join(cwd, 'config.json'), '{"private": "' + marker + '"invalid}');
  const result = cli(cwd, ['init', 'test', 'config.json']);
  assert.equal(result.status, 1);
  assert.ok(!result.stderr.includes(marker));
});

function providerFixture(cwd, { http = 200, payload, delay = 0 } = {}) {
  const shim = join(cwd, 'fetch-' + http + '-' + delay + '.mjs');
  const log = join(cwd, 'network.log');
  writeFileSync(shim, [
    "import { appendFileSync } from 'node:fs';",
    'globalThis.fetch = async () => {',
    'appendFileSync(' + JSON.stringify(log) + ', "request\\n");',
    'await new Promise(resolve => setTimeout(resolve, ' + delay + '));',
    'return Response.json(' + JSON.stringify(payload ?? {
      status_code: 20000,
      tasks: [{ status_code: 20000, id: 'fixture', result: [{
        model: 'known-model', markdown: 'Northstar Workshop.', sources: [],
      }] }],
    }) + ', {status:' + http + '});',
    '};',
  ].join('\n'));
  return { nodeArgs: ['--import', shim], env: { DATAFORSEO_LOGIN: 'fixture', DATAFORSEO_PASSWORD: 'fixture' } };
}

test('failure exit status and explicit retries are recorded and billed once per attempt ID', t => {
  const cwd = workspace(t);
  init(cwd);
  const args = ['collect', 'test', 'all', 'chatgpt-web-us'];
  const failed = cli(cwd, [...args, '--execute'], providerFixture(cwd, { http: 401 }));
  assert.equal(failed.status, 2, failed.stderr);
  assert.equal(failed.output.results[0].state, 'failed');
  const tickets = readdirSync(join(cwd, trackerPath, 'requests')).filter(name => name.endsWith('.json'));
  const ticket = JSON.parse(readFileSync(join(cwd, trackerPath, 'requests', tickets[0]), 'utf8'));
  assert.equal(ticket.state, 'failed');
  assert.ok(ticket.record);
  const duplicate = cli(cwd, [...args, '--execute']);
  assert.equal(duplicate.status, 2);
  assert.equal(duplicate.output.attempted, 0);
  const preview = cli(cwd, [...args, '--retry', 'credentials-fixed']);
  assert.equal(preview.status, 0, preview.stderr);
  assert.equal(preview.output.billableRequestsIfExecuted, 1);
  const retried = cli(cwd, [...args, '--retry', 'credentials-fixed', '--execute'], providerFixture(cwd));
  assert.equal(retried.status, 0, retried.stderr);
  assert.equal(retried.output.results[0].state, 'observed');
  const repeated = cli(cwd, [...args, '--retry', 'credentials-fixed', '--execute']);
  assert.equal(repeated.status, 0, repeated.stderr);
  assert.equal(repeated.output.attempted, 0);
  assert.equal(readFileSync(join(cwd, 'network.log'), 'utf8').trim().split('\n').length, 2);
});

test('a partial citation set cannot silently become a known complete source list', t => {
  const cwd = workspace(t);
  init(cwd);
  const result = record(cwd, '2026-11-03T10:00:00Z', {
    citationCoverage: 'partial', citations: ['https://northstar.example/docs?utm_source=x#reference'],
    diagnostics: { actualModel: 'test-model', authorization: 'secret-to-exclude' },
  });
  assert.equal(result.status, 0, result.stderr);
  const archive = JSON.parse(readFileSync(join(cwd, result.output.record), 'utf8'));
  assert.equal(archive.citationCoverage, 'partial');
  assert.deepEqual(archive.rawCitations, ['https://northstar.example/docs?utm_source=x#reference']);
  assert.equal(archive.diagnostics.authorization, undefined);
  const output = report(cwd).output.results.find(r => r.target.id === 'claude-ai-us').prompts[0].after;
  assert.equal(output.brands[0].cited, null);
});

test('equivalent target key order in a historical capture does not hide its results', t => {
  const cwd = workspace(t);
  init(cwd);
  const result = record(cwd, '2026-11-03T10:00:00Z');
  const file = join(cwd, result.output.record);
  const sample = JSON.parse(readFileSync(file, 'utf8'));
  sample.target = Object.fromEntries(Object.entries(sample.target).reverse());
  writeFileSync(file, JSON.stringify(sample));
  assert.equal(report(cwd).output.results.find(r => r.target.id === 'claude-ai-us').prompts[0].after.state, 'observed');
});

test('successful retry satisfies the normal weekly run and recovery finds a saved answer after a pending ticket', t => {
  const cwd = workspace(t);
  init(cwd);
  const args = ['collect', 'test', 'all', 'chatgpt-web-us'];
  assert.equal(cli(cwd, [...args, '--execute'], providerFixture(cwd, { http: 401 })).status, 2);
  assert.equal(cli(cwd, [...args, '--retry', 'recovered', '--execute'], providerFixture(cwd)).status, 0);
  const normal = cli(cwd, [...args, '--execute']);
  assert.equal(normal.status, 0, normal.stderr);
  assert.equal(normal.output.attempted, 0);
  const nextRetry = cli(cwd, [...args, '--retry', 'second', '--execute']);
  assert.equal(nextRetry.status, 0, nextRetry.stderr);
  assert.equal(nextRetry.output.attempted, 0);
  assert.equal(readFileSync(join(cwd, 'network.log'), 'utf8').trim().split('\n').length, 2);
  for (const file of readdirSync(join(cwd, trackerPath, 'requests'))) {
    const path = join(cwd, trackerPath, 'requests', file);
    const ticket = JSON.parse(readFileSync(path, 'utf8'));
    delete ticket.record;
    delete ticket.completedAt;
    ticket.state = 'requested';
    writeFileSync(path, JSON.stringify(ticket));
  }
  assert.equal(cli(cwd, [...args, '--execute']).status, 0);
});

test('retry-all skips completed or unstarted targets while repairing a failed one', t => {
  const cwd = workspace(t);
  init(cwd);
  const args = ['collect', 'test', 'all'];
  cli(cwd, [...args, 'chatgpt-web-us', '--execute'], providerFixture(cwd, { http: 401 }));
  const retry = cli(cwd, [...args, 'all', '--retry', 'recover-batch']);
  assert.equal(retry.status, 0, retry.stderr);
  assert.equal(retry.output.billableRequestsIfExecuted, 1);
  assert.equal(retry.output.records.find(row => row.target === 'gemini-web-us').priorState, 'initial-required');
  const result = cli(cwd, [...args, 'all', '--retry', 'recover-batch', '--execute'], providerFixture(cwd));
  assert.equal(result.status, 2, 'Unstarted target remains visible as incomplete');
  assert.ok(result.output.results.some(row => row.target === 'chatgpt-web-us' && row.state === 'observed'));
  assert.ok(result.output.results.some(row => row.target === 'gemini-web-us' && row.priorState === 'initial-required'));
});

test('old client records gain ignore protection and malformed partial history fails clearly', t => {
  const cwd = workspace(t);
  init(cwd);
  rmSync(join(cwd, '.gitignore'));
  const capture = record(cwd, '2026-11-03T10:00:00Z');
  assert.equal(capture.status, 0, capture.stderr);
  assert.ok(existsSync(join(cwd, '.gitignore')));
  const path = join(cwd, capture.output.record);
  const sample = JSON.parse(readFileSync(path, 'utf8'));
  writeFileSync(path, JSON.stringify({ ...sample, state: 'partial', answer: { invalid: true } }));
  const result = report(cwd);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Invalid observation archive/);
});

test('legacy 1.1.0 observation imports remain idempotent after upgrading', t => {
  for (const originalDiagnostics of [undefined, { taskId: 'original-task', actualModel: 'known-model' }]) {
    const cwd = workspace(t);
    init(cwd);
    const time = '2026-11-03T10:00:00Z';
    const imported = record(cwd, time, { diagnostics: originalDiagnostics });
    const originalPath = join(cwd, imported.output.record);
    const sample = JSON.parse(readFileSync(originalPath, 'utf8'));
    const { rawCitations, diagnostics, ...legacyFields } = sample;
    const legacy = originalDiagnostics ? { ...legacyFields, diagnostics: originalDiagnostics } : legacyFields;
    const oldName = createHash('sha256').update(JSON.stringify(legacy)).digest('hex') + '.json';
    const oldPath = join(cwd, trackerPath, 'observations', oldName);
    rmSync(originalPath);
    writeFileSync(oldPath, JSON.stringify(legacy));
    const again = record(cwd, time, { diagnostics: originalDiagnostics });
    assert.equal(again.status, 0, again.stderr);
    assert.equal(readdirSync(join(cwd, trackerPath, 'observations')).length, 1);
    assert.ok(again.output.record.endsWith(oldName));
  }
});

test('punctuation-only aliases cannot manufacture a brand mention', t => {
  const config = { ...example, brands: [{ id: 'formatting', name: 'Unmentioned Tool', aliases: ['**', '_'], domains: ['unmentioned.example'] }] };
  const cwd = workspace(t, config);
  init(cwd);
  record(cwd, '2026-11-03T10:00:00Z');
  const brand = report(cwd).output.results.find(r => r.target.id === 'claude-ai-us').prompts[0].after.brands[0];
  assert.equal(brand.mentioned, false);
});

test('two concurrent collection processes send one billable request for the same attempt', async t => {
  const cwd = workspace(t);
  init(cwd);
  const { nodeArgs, env } = providerFixture(cwd, { delay: 200 });
  const args = [...nodeArgs, script, 'collect', 'test', 'all', 'chatgpt-web-us', '--execute'];
  const run = () => new Promise((resolve, reject) => {
    const processHandle = spawn(process.execPath, args, {
      cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    processHandle.stdout.setEncoding('utf8').on('data', part => stdout += part);
    processHandle.stderr.setEncoding('utf8').on('data', part => stderr += part);
    processHandle.on('error', reject).on('close', status => resolve({ status, stdout, stderr }));
  });
  const results = await Promise.all([run(), run()]);
  assert.equal(results.filter(result => result.status === 0).length, 1, JSON.stringify(results));
  assert.equal(results.filter(result => result.status === 2).length, 1, JSON.stringify(results));
  assert.equal(readFileSync(join(cwd, 'network.log'), 'utf8').trim().split('\n').length, 1);
});

test('explicit same-week retest produces a new sample and is idempotent by attempt ID', t => {
  const cwd = workspace(t);
  init(cwd);
  const args = ['collect', 'test', 'all', 'chatgpt-web-us'];
  const mock = providerFixture(cwd);
  assert.equal(cli(cwd, [...args, '--execute'], mock).status, 0);
  assert.equal(cli(cwd, args).output.billableRequestsIfExecuted, 0);
  const preview = cli(cwd, [...args, '--retest', 'after-edit']);
  assert.equal(preview.status, 0, preview.stderr);
  assert.equal(preview.output.billableRequestsIfExecuted, 1);
  const result = cli(cwd, [...args, '--retest', 'after-edit', '--execute'], mock);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.output.attempted, 1);
  const repeated = cli(cwd, [...args, '--retest', 'after-edit', '--execute']);
  assert.equal(repeated.status, 0, repeated.stderr);
  assert.equal(repeated.output.attempted, 0);
  assert.equal(readFileSync(join(cwd, 'network.log'), 'utf8').trim().split('\n').length, 2);
  assert.equal(readdirSync(join(cwd, trackerPath, 'observations')).length, 2);
  assert.equal(cli(cwd, [...args, '--retry', 'a', '--retest', 'b']).status, 1);
});
