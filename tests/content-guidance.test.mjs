import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const guidance = join('references', 'search-guidance.md');
const clientSetup = join('skills', 'seo-keywords', 'rules', 'client-setup.md');
const read = path => readFileSync(join(root, path), 'utf8');
const markdownIn = folder => readdirSync(join(root, folder), { recursive: true })
  .filter(name => name.endsWith('.md'))
  .map(name => join(folder, name));
const instructions = ['commands', 'skills', 'references'].flatMap(markdownIn);

test('manifests describe the same plugin at one version', () => {
  const plugin = JSON.parse(read('.claude-plugin/plugin.json'));
  const marketplace = JSON.parse(read('.claude-plugin/marketplace.json'));
  const [entry] = marketplace.plugins;
  assert.match(plugin.version, /^\d+\.\d+\.\d+$/);
  assert.equal(entry.name, plugin.name);
  assert.equal(entry.version, plugin.version);
  assert.equal(marketplace.metadata.version, plugin.version);
  assert.equal(entry.repository, plugin.repository);
});

test('commands and skills write client data to one layout', () => {
  for (const file of instructions.filter(name => name !== clientSetup)) {
    assert.doesNotMatch(read(file), /\bClients\//, file);
  }
  assert.match(read(clientSetup), /Clients\/\{client-name\}\//);
});

test('skill descriptions fit the 1024 character limit', () => {
  for (const file of instructions.filter(name => name.endsWith('/SKILL.md'))) {
    const [, frontmatter] = read(file).split(/^---$/m);
    const description = frontmatter.slice(frontmatter.indexOf('description:') + 12)
      .replace(/\n[a-z-]+: [\s\S]*$/, '').replace(/^\s*\|\s*\n/, '').replace(/^ {2}/gm, '').trim();
    assert.ok(description.length > 0 && description.length <= 1024, `${file}: ${description.length}`);
  }
});

test('relative links resolve', () => {
  for (const file of [...instructions, 'README.md', 'LOCAL-UPDATE.md']) {
    const prose = read(file).replace(/```[\s\S]*?```/g, '');
    for (const [, target] of prose.matchAll(/\]\(([^)\s#]+)(?:#[^)]*)?\)/g)) {
      if (/^[a-z]+:/i.test(target) || target.includes('{')) continue;
      assert.ok(existsSync(resolve(root, dirname(file), target)), `${file} -> ${target}`);
    }
  }
});

test('advice that current search documentation contradicts stays out', () => {
  const retired = [
    /client-conversion opportunity/i,
    /opted out of AI search/i,
    /most impactful for AEO/i,
    /rich results in SERP/i,
    /SpecialAnnouncement/,
    /\bLSI\b/,
    /density[^\n]{0,20}1-2%/i,
    /word count >=/i,
    /Prerender\.io|Rendertron/i,
  ];
  for (const file of instructions) {
    for (const claim of retired) assert.doesNotMatch(read(file), claim, file);
  }
});

test('search guidance is dated, sourced and linked where advice is given', () => {
  assert.match(read(guidance), /^Checked on \d{4}-\d{2}-\d{2}\./m);
  for (const page of ['ai-optimization-guide', 'gen-ai-controls', 'spam-policies', 'core-updates', 'javascript-seo-basics']) {
    assert.match(read(guidance), new RegExp('https://developers\\.google\\.com/search/docs/[a-z/-]*' + page));
  }
  const users = [
    'references/provider-routing.md',
    ...['aeo-check', 'audit', 'competitor-compare', 'content-brief', 'content-decay', 'enhance-aeo', 'power_report', 'quick-win', 'report', 'schema', 'score-page', 'topic-map'].map(name => `commands/${name}.md`),
    ...['buyer-research', 'content-pipeline', 'mentions-and-reviews', 'page-builder', 'search-actions', 'seo-aeo', 'seo-backlinks', 'seo-competitor', 'seo-content', 'seo-keywords', 'seo-local', 'seo-review', 'seo-technical-audit'].map(name => `skills/${name}/SKILL.md`),
  ];
  for (const file of users) assert.match(read(file), /search-guidance\.md/, file);
});

test('README opens with the sponsor and a logo that exists', () => {
  const [opening] = read('README.md').split(/^# /m);
  assert.match(opening, /Sponsored by/);
  assert.match(opening, /href="https:\/\/publishanswers\.com"/);
  const logos = [...opening.matchAll(/src="([^"]+)"/g)].map(([, src]) => src);
  assert.ok(logos.length > 0);
  for (const logo of logos) assert.ok(existsSync(join(root, logo)), logo);
});
