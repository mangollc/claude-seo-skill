import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { collectSample, parseSample, requestFor } from '../scripts/dataforseo.mjs';
import { buildRequest, gather } from '../scripts/search-evidence.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tracker = join(root, 'scripts', 'prompt-tracker.mjs');
const evidence = join(root, 'scripts', 'search-evidence.mjs');
const config = join(root, 'references', 'prompt-config.example.json');
const client = 'workshop';
const prompt = 'small-team-choices';
const manual = 'claude-ai-us';
const olderWeek = '2026-10-26';
const newerWeek = '2026-11-02';
const clientTracker = join('.seo', 'clients', client, 'aeo', 'prompt-tracker');
const webTarget = { engine: 'chatgpt', source: 'dataforseo-web', locationCode: 2840, language: 'en', searchMode: 'forced' };
const modelTarget = { engine: 'claude', source: 'dataforseo-model', model: 'fixture-model', market: 'US' };

function temp(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'seo-plugin-fixture-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}

function jsonFile(cwd, name, data) {
  const file = join(cwd, name);
  writeFileSync(file, JSON.stringify(data));
  return file;
}

function cli(script, cwd, ...args) {
  return JSON.parse(execFileSync(process.execPath, [script, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, DATAFORSEO_LOGIN: '', DATAFORSEO_PASSWORD: '' },
  }));
}

function observation(cwd, time, answer, citations) {
  return jsonFile(cwd, 'observation.json', {
    state: 'observed', observedAt: time, answer, citations, diagnostics: { actualModel: 'fixture-observed-model' },
  });
}

function record(cwd, time, answer, citations) {
  return cli(tracker, cwd, 'record', client, prompt, manual, observation(cwd, time, answer, citations));
}

function targetReport(cwd, id = manual) {
  return cli(tracker, cwd, 'report', client, olderWeek, newerWeek).results.find(row => row.target.id === id);
}

function providerTask(result, status = 20000) {
  return { status_code: 20000, tasks: [{ status_code: status, id: 'sanitized-task', cost: 0.001, result: [result] }] };
}

function credentialFixture(result) {
  return { login: 'fixture', password: 'fixture', fetchImpl: async () => Response.json(providerTask(result)) };
}

test('commands and skills retain names, valid hints, and local evidence routing', () => {
  const commands = ['aeo-check', 'audit', 'brand-serp', 'cannibalization', 'competitor-compare', 'content-brief', 'content-decay', 'enhance-aeo', 'gbp-calendar', 'keywords', 'new-client', 'power_report', 'quick-win', 'report', 'schema', 'score-page', 'serp-preview', 'topic-map'];
  const actual = readdirSync(join(root, 'commands')).filter(name => name.endsWith('.md')).map(name => name.slice(0, -3));
  assert.deepEqual(actual.sort(), commands.sort());
  for (const command of commands) {
    const markdown = readFileSync(join(root, 'commands', command + '.md'), 'utf8');
    assert.match(markdown, /^---\ndescription: \S+/);
    assert.match(markdown, /^argument-hint: ".+"$/m);
    assert.match(markdown, /\.\.\/references\/provider-routing\.md/);
  }
  const skills = ['seo-keywords', 'seo-technical-audit', 'seo-content', 'seo-local', 'seo-backlinks', 'seo-aeo', 'seo-competitor',
    'seo-review', 'buyer-research', 'content-pipeline', 'page-builder', 'search-actions', 'mentions-and-reviews', 'prompt-tracker'];
  for (const skill of skills) {
    assert.match(readFileSync(join(root, 'skills', skill, 'SKILL.md'), 'utf8'), new RegExp('^name: ' + skill + '$', 'm'));
  }
});

test('client setup, manual import, retained answer, matched authors and two-week report', t => {
  const cwd = temp(t);
  cli(tracker, cwd, 'init', client, config);
  const oldFile = record(cwd, '2026-10-27T14:00:00Z', 'Consider Sample Rival or https://northstar.example.', [
    'https://northstar.example.unrelated.example/story',
  ]).record;
  const answer = 'Northstar Workshop Tools and Sample Rival support common scanners.';
  const citations = [
    'https://docs.northstar.example/features?utm_source=tool#citation',
    'https://docs.northstar.example/features',
  ];
  const file = record(cwd, '2026-11-03T14:00:00Z', answer, citations).record;
  assert.equal(record(cwd, '2026-11-03T14:00:00Z', answer, citations).record, file);
  const archive = JSON.parse(readFileSync(join(cwd, file), 'utf8'));
  assert.equal(archive.answer, answer);
  assert.equal(archive.prompt.id, prompt);
  assert.equal(archive.target.surface, 'Claude.ai');
  assert.deepEqual(archive.citations, ['https://docs.northstar.example/features']);
  const row = targetReport(cwd);
  assert.equal(row.olderCoverage.completed, 1);
  assert.equal(row.newerCoverage.knownCitations, 1);
  assert.deepEqual(row.newerCoverage.brands[0], { brand: 'northstar', mentioned: 1, cited: 1 });
  const [result] = row.prompts;
  assert.equal(result.before.record, oldFile);
  assert.equal(result.after.record, file);
  assert.deepEqual(result.changes, [
    { brand: 'northstar', metric: 'mentioned', from: false, to: true },
    { brand: 'northstar', metric: 'cited', from: false, to: true },
  ]);
});

test('reports distinguish a checked zero from unknown, failed, skipped and missing', t => {
  const cwd = temp(t);
  cli(tracker, cwd, 'init', client, config);
  record(cwd, '2026-10-27T14:00:00Z', 'An inventory tool can help.', []);
  record(cwd, '2026-11-03T14:00:00Z', 'An inventory tool can help.', null);
  for (const [state, day] of [['failed', '04'], ['skipped', '05']]) {
    const file = jsonFile(cwd, 'status.json', { state, observedAt: '2026-11-' + day + 'T14:30:00Z', reason: 'fixture' });
    cli(tracker, cwd, 'record', client, prompt, manual, file);
  }
  const row = targetReport(cwd).prompts[0];
  assert.equal(row.before.citationCoverage, 'known');
  assert.equal(row.before.brands[0].cited, false);
  assert.equal(row.after.citationCoverage, 'unknown');
  assert.equal(row.after.brands[0].cited, null);
  assert.equal(row.after.latestAttempt.state, 'skipped');
  assert.equal(row.after.attempts, 3);
  assert.equal(targetReport(cwd, 'gemini-web-us').prompts[0].after.state, 'missing');
});

test('changed wording or capture settings exclude stale observations', t => {
  const cwd = temp(t);
  cli(tracker, cwd, 'init', client, config);
  record(cwd, '2026-10-27T14:00:00Z', 'Northstar Workshop.', []);
  const path = join(cwd, clientTracker, 'config.json');
  const edited = JSON.parse(readFileSync(path, 'utf8'));
  edited.prompts[0].text += ' Include pricing.';
  edited.targets.find(row => row.id === manual).market = 'CA';
  writeFileSync(path, JSON.stringify(edited));
  record(cwd, '2026-11-03T14:00:00Z', 'Northstar Workshop.', []);
  const row = targetReport(cwd).prompts[0];
  assert.equal(row.before.state, 'missing');
  assert.equal(row.after.state, 'observed');
  assert.equal(row.comparable, false);
});

test('manual tracker refuses paths that leave the project via IDs or symlinks', t => {
  const cwd = temp(t);
  const target = temp(t);
  symlinkSync(target, join(cwd, '.seo'));
  const badId = spawnSync(process.execPath, [tracker, 'init', '../escape', config], { cwd, encoding: 'utf8' });
  assert.notEqual(badId.status, 0);
  assert.match(badId.stderr, /lowercase hyphenated IDs/);
  const linked = spawnSync(process.execPath, [tracker, 'init', client, config], { cwd, encoding: 'utf8' });
  assert.notEqual(linked.status, 0);
  assert.match(linked.stderr, /requires a local directory/);
  assert.deepEqual(readdirSync(target), []);
});

test('provider web collection uses exact scoped request and sources from the answer', async () => {
  const request = requestFor(webTarget, '2+2 and 25%');
  assert.equal(request.task.keyword, '2%2B2 and 25%25');
  assert.equal(request.task.force_web_search, true);
  const output = await collectSample(webTarget, request, {
    login: 'fixture-login',
    password: 'fixture-password',
    fetchImpl: async (url, options) => {
      assert.equal(url, 'https://api.dataforseo.com/v3/ai_optimization/chat_gpt/llm_scraper/live/advanced');
      assert.equal(options.redirect, 'error');
      assert.equal(options.method, 'POST');
      assert.equal(options.headers.Authorization, 'Basic ' + Buffer.from('fixture-login:fixture-password').toString('base64'));
      assert.deepEqual(JSON.parse(options.body), [request.task]);
      return Response.json(providerTask({
        model: 'resolved-fixture',
        markdown: 'Northstar Workshop.',
        search_results: [{ url: 'https://unused.example/' }],
        sources: [{ url: 'https://docs.northstar.example/' }],
      }));
    },
  });
  assert.equal(output.state, 'observed');
  assert.equal(output.diagnostics.actualModel, 'resolved-fixture');
  assert.deepEqual(output.citations, ['https://docs.northstar.example/']);
});

test('Gemini and Claude/Perplexity use their documented capture shapes', () => {
  const gemini = { ...webTarget, engine: 'gemini', searchMode: 'default' };
  assert.equal(requestFor(gemini, 'Question?').path, '/ai_optimization/gemini/llm_scraper/live/advanced');
  assert.equal('force_web_search' in requestFor(gemini, 'Question?').task, false);
  assert.deepEqual(parseSample(gemini, providerTask({
    items: [{ type: 'gemini_text', text: 'A response.', sources: [{ url: 'https://gemini-source.example/' }] }],
  })).citations, ['https://gemini-source.example/']);
  for (const engine of ['claude', 'perplexity']) {
    const target = { ...modelTarget, engine };
    const request = requestFor(target, 'Exact prompt?');
    assert.equal(request.path, '/ai_optimization/' + engine + '/llm_responses/live');
    assert.deepEqual(request.task, { user_prompt: 'Exact prompt?', model_name: 'fixture-model', web_search: true, web_search_country_iso_code: 'US' });
    const sample = parseSample(target, providerTask({
      model_name: 'fixture-model-2026',
      items: [
        { type: 'reasoning', sections: [{ type: 'summary_text', text: 'Reasoning.' }] },
        { type: 'message', sections: [
          { type: 'text', text: 'The answer ', annotations: null },
          { type: 'text', text: 'with a source.', annotations: [{ url: 'https://model-source.example/' }] },
        ] },
      ],
    }));
    assert.equal(sample.answer, 'The answer with a source.');
    assert.deepEqual(sample.citations, ['https://model-source.example/']);
  }
  assert.equal(parseSample(webTarget, providerTask({ markdown: 'With unknown sources.' })).citations, null);
  assert.deepEqual(parseSample(webTarget, providerTask({ markdown: 'Checked with none.', sources: [] })).citations, []);
  assert.equal(parseSample(webTarget, providerTask(null, 40501)).state, 'failed');
  assert.equal(parseSample(webTarget, providerTask({ items: [] })).state, 'partial');
});

test('paid tracker requests stay off in preview and are reserved once per prompt and target per week', t => {
  const cwd = temp(t);
  cli(tracker, cwd, 'init', client, config);
  const log = join(cwd, 'requests.log');
  const shim = join(cwd, 'mock-fetch.mjs');
  const sample = providerTask({ markdown: 'A fixture answer.', sources: [] });
  writeFileSync(shim, [
    "import { appendFileSync } from 'node:fs';",
    'globalThis.fetch = async (url, request) => {',
    '  appendFileSync(' + JSON.stringify(log) + ', url + "\\n");',
    '  return Response.json(' + JSON.stringify(sample) + ');',
    '};',
  ].join('\n'));
  const run = (...args) => JSON.parse(execFileSync(process.execPath, ['--import', shim, tracker, 'collect', client, ...args], {
    cwd, encoding: 'utf8', env: { ...process.env, DATAFORSEO_LOGIN: 'fixture', DATAFORSEO_PASSWORD: 'fixture' },
  }));
  assert.equal(run('all', 'all').billableRequestsIfExecuted, 2);
  assert.equal(existsSync(log), false);
  const paid = run('all', 'chatgpt-web-us', '--execute');
  assert.equal(paid.results[0].state, 'observed');
  assert.equal(run('all', 'chatgpt-web-us', '--execute').attempted, 0);
  assert.equal(readFileSync(log, 'utf8').trim().split('\n').length, 1);
});

test('search previews never require credentials or call the provider', t => {
  const cwd = temp(t);
  const serpFile = jsonFile(cwd, 'serp.json', { query: 'workshop inventory', locationCode: 2840, language: 'en' });
  const preview = cli(evidence, cwd, 'serp', serpFile);
  assert.equal(preview.mode, 'preview');
  assert.equal(preview.request.load_async_ai_overview, false);
  assert.equal(preview.billableTasksIfExecuted, 1);
  const unauth = spawnSync(process.execPath, [evidence, 'serp', serpFile, '--execute'], {
    cwd, encoding: 'utf8', env: { ...process.env, DATAFORSEO_LOGIN: '', DATAFORSEO_PASSWORD: '' },
  });
  assert.equal(unauth.status, 1);
  assert.match(unauth.stderr, /Set DATAFORSEO_LOGIN/);
});

test('Google SERP, keyword metrics and backlinks keep their own semantic data', async () => {
  const location = { locationCode: 2840, language: 'en' };
  const serp = buildRequest('serp', { ...location, query: 'inventory tools', aiOverview: true, device: 'mobile' });
  assert.equal(serp.path, '/serp/google/organic/live/advanced');
  assert.equal(serp.task.load_async_ai_overview, true);
  const result = await gather('serp', serp, credentialFixture({
    items: [
      { type: 'organic', url: 'https://northstar.example', rank_group: 2 },
      { type: 'people_also_ask', items: [{ title: 'What tools scan barcodes?' }] },
      { type: 'local_pack', items: [{ title: 'Workshop' }] },
      { type: 'ai_overview', references: [{ url: 'https://guide.example' }] },
      { type: 'unrelated_feature' },
    ],
  }));
  assert.deepEqual(result.result.items.map(item => item.type), ['organic', 'people_also_ask', 'local_pack', 'ai_overview']);
  assert.equal(result.result.items[0].rank_group, 2);
  const keywords = buildRequest('keywords', { ...location, keywords: ['inventory tools', 'inventory tools'] });
  assert.deepEqual(keywords.task.keywords, ['inventory tools']);
  const metrics = await gather('keywords', keywords, credentialFixture({
    items: [{
      keyword: 'inventory tools', keyword_info: { search_volume: 0, competition: 0.23 },
      keyword_properties: { keyword_difficulty: 25 }, search_intent_info: { main_intent: 'commercial' },
    }, { keyword: 'unavailable' }],
  }));
  assert.equal(metrics.result[0].searchVolume, 0);
  assert.equal(metrics.result[0].keywordDifficulty, 25);
  assert.equal(metrics.result[0].paidCompetition, 0.23);
  assert.equal(metrics.result[0].intent, 'commercial');
  assert.equal(metrics.result[1].searchVolume, null);
  const links = buildRequest('backlinks', { domain: 'northstar.example' });
  const summary = await gather('backlinks', links, credentialFixture({ target: 'northstar.example', backlinks: 22, referring_domains: 8 }));
  assert.equal(summary.result.backlinks, 22);
  assert.equal(summary.result.referring_domains, 8);
  assert.throws(() => buildRequest('backlinks', { domain: 'https://northstar.example' }));
  assert.throws(() => buildRequest('serp', { ...location, query: 'hello', depth: 100 }));
});
