import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { collectSample, collectSearchEvidence, parseSample, requestFor } from '../scripts/dataforseo.mjs';
import { buildRequest, gather } from '../scripts/search-evidence.mjs';

const web = { source: 'dataforseo-web', engine: 'chatgpt', locationCode: 2840, language: 'en', searchMode: 'forced' };
const model = { source: 'dataforseo-model', engine: 'claude', model: 'fixture-model', market: 'US' };
const locale = { locationCode: 2840, language: 'en' };
const envelope = result => ({ status_code: 20000, tasks: [{ id: 'fixture-task', status_code: 20000, cost: 0.002, result: [result] }] });
const credentials = payload => ({ login: 'fixture', password: 'fixture', fetchImpl: async () => Response.json(payload) });
const message = sections => ({ type: 'message', sections });

test('missing annotations do not turn incomplete citation evidence into a checked zero', () => {
  const result = parseSample(model, envelope({
    model_name: 'fixture-actual', web_search: true, datetime: '2026-11-16 12:00:00 +00:00',
    items: [message([
      { type: 'text', text: 'A factual answer.', annotations: [] },
      { type: 'text', text: ' More text with missing annotations.' },
    ])],
  }));
  assert.equal(result.state, 'observed');
  assert.equal(result.citationCoverage, 'partial');
  assert.deepEqual(result.citations, []);
  assert.equal(result.diagnostics.webSearchUsed, true);
  assert.equal(result.diagnostics.providerDate, '2026-11-16 12:00:00 +00:00');
});

test('malformed message sections retain available evidence and report partial answer coverage', () => {
  const result = parseSample(model, envelope({
    model_name: 'fixture-actual',
    items: [
      message([{ type: 'text', text: 'A retained fact.', annotations: [{ url: 'https://verified.example/' }] }, null]),
      message([{ type: 'text', text: { broken: true }, annotations: [] }]),
    ],
  }));
  assert.equal(result.state, 'partial');
  assert.match(result.answer, /A retained fact/);
  assert.doesNotMatch(result.answer, /\[object Object\]/);
  assert.deepEqual(result.citations, ['https://verified.example/']);
  assert.equal(result.citationCoverage, 'partial');
});

test('multi-message model output retains boundaries and excludes reasoning', () => {
  const result = parseSample(model, envelope({
    items: [
      { type: 'reasoning', sections: [{ type: 'summary_text', text: 'Private reasoning.' }] },
      message([{ type: 'text', text: 'First message.', annotations: null }]),
      message([{ type: 'text', text: 'Final answer', annotations: [{ url: 'https://final.example/' }] }]),
    ],
  }));
  assert.equal(result.answer, 'First message.\n\nFinal answer');
  assert.equal(result.citationCoverage, 'known');
});

test('web fallback includes tables and text sources for both ChatGPT and Gemini', () => {
  for (const engine of ['chatgpt', 'gemini']) {
    const prefix = engine === 'chatgpt' ? 'chat_gpt' : 'gemini';
    const result = parseSample({ ...web, engine }, envelope({
      model: 'fixture-actual',
      items: [
        { type: prefix + '_text', markdown: 'A paragraph.', sources: [{ url: 'https://paragraph.example/' }] },
        { type: prefix + '_table', markdown: '| Tool | Cost |\n| --- | --- |\n| Sample | 20 |', sources: [] },
      ],
    }));
    assert.match(result.answer, /\| Sample \| 20 \|/);
    assert.deepEqual(result.citations, ['https://paragraph.example/']);
    assert.equal(result.citationCoverage, 'known');
  }
});

test('malformed source URLs remain partial evidence and never become false known-zero coverage', () => {
  const sample = parseSample(web, envelope({
    markdown: 'An answer.',
    sources: [{ url: 'https://valid.example/' }, { url: 'javascript:alert(1)' }, null],
  }));
  assert.equal(sample.citationCoverage, 'partial');
  assert.deepEqual(sample.citations, ['https://valid.example/']);
  const unknown = parseSample(web, envelope({ markdown: 'An answer.' }));
  assert.equal(unknown.citationCoverage, 'unknown');
  assert.equal(unknown.citations, null);
});

test('typed network, HTTP, provider and malformed response failures do not leak credentials', async () => {
  const req = requestFor(web, 'A sample prompt');
  const timedOut = await collectSample(web, req, {
    login: 'sensitive-login', password: 'sensitive-password',
    fetchImpl: async () => { throw new Error('sensitive-password'); },
  });
  assert.equal(timedOut.state, 'failed');
  assert.doesNotMatch(JSON.stringify(timedOut), /sensitive/);
  const http = await collectSample(web, req, {
    login: 'fixture', password: 'fixture', fetchImpl: async () => new Response('secret', { status: 401 }),
  });
  assert.match(http.reason, /401/);
  const rejected = await collectSearchEvidence(req, credentials({
    status_code: 20000, tasks: [{ id: 'failed-task', status_code: 40501, cost: 0.003, result: null }],
  }));
  assert.equal(rejected.state, 'failed');
  assert.equal(rejected.diagnostics.taskId, 'failed-task');
  assert.equal(rejected.diagnostics.costUsd, 0.003);
  assert.match(rejected.reason, /40501/);
  assert.equal(parseSample(web, envelope('unexpected scalar')).state, 'failed');
  const empty = await collectSample(web, req, credentials(null));
  assert.equal(empty.state, 'failed');
  assert.match(empty.reason, /complete result/);
  const blank = await collectSearchEvidence(req, credentials(false));
  assert.equal(blank.state, 'failed');
  assert.match(blank.reason, /complete result/);
});

test('keyword validation follows the documented 80 character and ten word limits', () => {
  assert.throws(() => buildRequest('keywords', { ...locale, keywords: ['one two three four five six seven eight nine ten eleven'] }), /10 words/);
  const request = buildRequest('keywords', { ...locale, keywords: ['C++ Tools', 'c++ tools'] });
  assert.deepEqual(request.task.keywords, ['c%2B%2B tools']);
});

test('omitted keyword rows stay visible with unknown metrics', async () => {
  const req = buildRequest('keywords', { ...locale, keywords: ['observed term', 'Missing Term'] });
  const result = await gather('keywords', req, credentials(envelope({
    items: [{ keyword: 'observed term', keyword_info: { search_volume: 0 }, keyword_properties: { keyword_difficulty: 0 } }],
  })));
  assert.equal(result.state, 'observed');
  assert.equal(result.result.length, 2);
  assert.equal(result.result[0].searchVolume, 0);
  assert.equal(result.result[0].keywordDifficulty, 0);
  assert.equal(result.result[1].keyword, 'missing term');
  assert.equal(result.result[1].searchVolume, null);
  assert.equal(result.result[1].available, false);
  assert.deepEqual(result.coverage, { requested: 2, returned: 1, missing: ['missing term'] });
});

test('null SERP/keyword items and incomplete backlink summaries are partial without throwing', async () => {
  const serp = await gather('serp', buildRequest('serp', { ...locale, query: 'example' }), credentials(envelope({
    items: [null, { type: 'organic', url: 'https://example.com/' }],
  })));
  assert.equal(serp.state, 'partial');
  assert.equal(serp.result.items.length, 1);
  const keywords = await gather('keywords', buildRequest('keywords', { ...locale, keywords: ['example'] }), credentials(envelope({
    items: [null, { keyword: 'example', keyword_info: { search_volume: 12 } }],
  })));
  assert.equal(keywords.state, 'partial');
  assert.equal(keywords.result[0].searchVolume, 12);
  const backlinks = await gather('backlinks', buildRequest('backlinks', { domain: 'example.com' }), credentials(envelope({})));
  assert.equal(backlinks.state, 'partial');
  assert.equal(backlinks.result.backlinks, null);
});

test('preview limits reject malformed provider inputs before a billable request', () => {
  assert.throws(() => requestFor(web, 5), /prompt/);
  assert.throws(() => requestFor(model, ''), /prompt/);
  assert.throws(() => buildRequest('backlinks', { domain: 'a'.repeat(64) + '.example' }), /domain/);
  assert.throws(() => buildRequest('serp', { ...locale, query: 'a'.repeat(701) }), /limit/);
});

test('invalid search input never prints the request contents', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'seo-provider-input-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const file = join(cwd, 'request.json');
  writeFileSync(file, '{private-fixture-content');
  const script = fileURLToPath(new URL('../scripts/search-evidence.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [script, 'serp', file], { cwd, encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /invalid JSON/);
  assert.doesNotMatch(result.stderr, /private-fixture-content/);
});
