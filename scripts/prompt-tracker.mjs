import { createHash, randomUUID } from 'node:crypto';
import { linkSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { collectSample, credentialsFromEnv, requestFor } from './dataforseo.mjs';

const dayMs = 86400000;
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const engines = new Set(['chatgpt', 'gemini', 'claude', 'perplexity', 'google-ai-overviews', 'google-ai-mode', 'bing-copilot']);
const states = new Set(['observed', 'partial', 'failed', 'skipped']);

function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}

function id(value) {
  requireValue(typeof value === 'string' && value.length <= 60 && slug.test(value), 'Use lowercase hyphenated IDs, up to 60 characters.');
  return value;
}

function nonempty(value, field) {
  requireValue(typeof value === 'string' && value.trim(), 'Provide ' + field + '.');
  return value;
}

function readJson(file) {
  const text = readFileSync(file, 'utf8');
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Invalid JSON in ' + file + '. Correct the JSON syntax and try again.');
  }
}

function protectHistory(root) {
  const file = join(root, '.gitignore');
  const stat = lstatSync(file, { throwIfNoEntry: false });
  requireValue(!stat || stat.isFile(), 'Use a regular .gitignore file for local tracker history.');
  const contents = stat ? readFileSync(file, 'utf8') : '';
  if (contents.trimEnd().split(/\r?\n/).at(-1) === '/.seo/') return;
  writeFileSync(file, (contents && !contents.endsWith('\n') ? '\n' : '') + '/.seo/\n', { flag: 'a' });
}

function timestamp(value) {
  const parts = typeof value === 'string' && value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/i);
  requireValue(parts && Number.isFinite(Date.parse(value)), 'Provide an ISO timestamp with seconds and a timezone.');
  const [year, month, day, hour, minute, second] = parts.slice(1, 7).map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const monthDays = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  requireValue(month >= 1 && month <= 12 && day >= 1 && day <= monthDays[month - 1]
    && hour < 24 && minute < 60 && second < 60, 'The observedAt timestamp contains an invalid calendar date or time.');
  return new Date(value).toISOString();
}

function diagnostics(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const text = Object.fromEntries(['actualModel', 'taskId', 'providerDate']
    .filter(key => typeof raw[key] === 'string' && raw[key].trim())
    .map(key => [key, raw[key]]));
  return {
    ...text,
    ...(Number.isFinite(raw.costUsd) && raw.costUsd >= 0 ? { costUsd: raw.costUsd } : {}),
    ...(typeof raw.webSearchUsed === 'boolean' ? { webSearchUsed: raw.webSearchUsed } : {}),
  };
}

function writeJson(file, data, exclusive = false) {
  const contents = JSON.stringify(data, null, 2) + '\n';
  const temp = file + '.' + randomUUID() + '.part';
  try {
    writeFileSync(temp, contents, { flag: 'wx', mode: 0o600 });
    if (exclusive) linkSync(temp, file);
    else renameSync(temp, file);
  } finally {
    rmSync(temp, { force: true });
  }
}

function hash(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function directory(root, parts, create) {
  for (const part of parts) {
    root = join(root, part);
    if (create) {
      try {
        mkdirSync(root, { mode: 0o700 });
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
      }
    }
    requireValue(lstatSync(root, { throwIfNoEntry: false })?.isDirectory(), 'Tracker requires a local directory at ' + root);
  }
  return root;
}

function namedRows(rows, field, normalize) {
  requireValue(Array.isArray(rows) && rows.length, 'Provide at least one entry in ' + field + '.');
  const mapped = rows.map(row => ({ id: id(row?.id), ...normalize(row) }));
  requireValue(new Set(mapped.map(row => row.id)).size === mapped.length, field + ' IDs must be unique.');
  return mapped;
}

function normalizeConfig(raw) {
  requireValue(raw && typeof raw === 'object' && !Array.isArray(raw), 'Provide a tracker config object.');
  const brands = namedRows(raw?.brands, 'brands', row => {
    const name = nonempty(row.name, 'brand name');
    requireValue(row.aliases === undefined || Array.isArray(row.aliases), 'Brand aliases must be an array.');
    const aliases = [name, ...(row.aliases ?? [])].map(alias => nonempty(alias, 'brand alias').trim());
    requireValue(Array.isArray(row.domains) && row.domains.length, 'Provide brand domains.');
    const domains = row.domains.map(domain => {
      const normalized = nonempty(domain, 'brand domain').trim().toLowerCase().replace(/\.$/, '');
      requireValue(/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z](?:[a-z0-9-]*[a-z0-9])?$/.test(normalized),
        'Brand domains must be hostnames such as example.com.');
      return normalized;
    });
    return { name, aliases: [...new Set(aliases)], domains: [...new Set(domains)] };
  });
  const prompts = namedRows(raw.prompts, 'prompts', row => ({ text: nonempty(row.text, 'prompt text') }));
  requireValue(prompts.every(prompt => prompt.id !== 'all'), 'The prompt ID all is reserved.');
  const targets = namedRows(raw.targets, 'targets', row => {
    requireValue(row.id !== 'all', 'The target ID all is reserved.');
    requireValue(engines.has(row.engine), 'Choose a supported engine.');
    requireValue(['manual', 'dataforseo-web', 'dataforseo-model'].includes(row.source), 'Choose a supported capture source.');
    const target = {
      engine: row.engine,
      source: row.source,
      surface: row.source === 'manual' ? nonempty(row.surface, 'manual surface') : row.source,
      model: row.model ? nonempty(row.model, 'model') : null,
      market: nonempty(row.market, 'market or unknown'),
      language: nonempty(row.language, 'language or unknown'),
      searchMode: nonempty(row.searchMode, 'search mode'),
      locationCode: row.locationCode ?? null,
    };
    if (row.source === 'dataforseo-web') {
      requireValue(Number.isInteger(target.locationCode) && target.locationCode > 0 && /^[a-z]{2,3}(?:-[a-z]{2})?$/.test(target.language),
        'Web sampling requires a DataForSEO locationCode and language code.');
      const modes = target.engine === 'chatgpt' ? ['default', 'forced'] : ['default'];
      requireValue(modes.includes(target.searchMode) && target.model === null, 'Web samples use the provider model and a supported search mode.');
      requestFor(target, 'Validation');
    }
    if (row.source === 'dataforseo-model') {
      requireValue(target.model && target.searchMode === 'web', 'Model samples require an explicit model and searchMode "web".');
      requireValue(/^[A-Z]{2}$/.test(target.market), 'Model sampling requires a two-letter uppercase country code.');
      requestFor(target, 'Validation');
    }
    return target;
  });
  return { brands, prompts, targets };
}

function normalizeUrl(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
    url.hash = '';
    for (const param of [...url.searchParams.keys()]) {
      if (/^(utm_.+|gclid|fbclid)$/i.test(param)) url.searchParams.delete(param);
    }
    return url.href;
  } catch {
    return null;
  }
}

function capture(folder, prompt, target, raw, observedAt = raw?.observedAt) {
  const capturedAt = timestamp(observedAt);
  requireValue(raw && typeof raw === 'object' && !Array.isArray(raw), 'Provide an observation object.');
  requireValue(states.has(raw.state), 'Choose observed, partial, failed, or skipped.');
  const answer = raw.answer ?? null;
  requireValue(answer === null || typeof answer === 'string', 'The answer must be text.');
  if (raw.state === 'observed') nonempty(answer, 'answer text');
  const supplied = raw.citations ?? null;
  requireValue(supplied === null || Array.isArray(supplied), 'Citations must be an array of URLs or null for unknown coverage.');
  const validUrls = supplied?.map(normalizeUrl) ?? [];
  if (target.source === 'manual') {
    requireValue(validUrls.every(Boolean), 'Use absolute HTTP(S) citation URLs without embedded credentials.');
  }
  requireValue(raw.citationCoverage === undefined || ['known', 'partial', 'unknown'].includes(raw.citationCoverage), 'Choose known, partial, or unknown citation coverage.');
  const derivedCoverage = supplied !== null && validUrls.every(Boolean) ? 'known'
    : validUrls.some(Boolean) ? 'partial' : 'unknown';
  const levels = ['unknown', 'partial', 'known'];
  const citationCoverage = levels[Math.min(levels.indexOf(derivedCoverage), levels.indexOf(raw.citationCoverage ?? derivedCoverage))];
  const row = {
    observedAt: capturedAt,
    prompt,
    target,
    state: raw.state,
    answer,
    citations: [...new Set(validUrls.filter(Boolean))],
    rawCitations: supplied?.filter(value => normalizeUrl(value)) ?? [],
    citationCoverage,
    ...(typeof raw.reason === 'string' ? { reason: raw.reason } : {}),
    diagnostics: diagnostics(raw.diagnostics),
  };
  const file = join(folder, hash(row) + '.json');
  const { rawCitations, diagnostics: metadata, ...legacyFields } = row;
  // Use the original metadata order only when locating an archive written by 1.1.0.
  const legacy = raw.diagnostics ? { ...legacyFields, diagnostics: raw.diagnostics } : legacyFields;
  const legacyFile = join(folder, hash(legacy) + '.json');
  const existing = [file, legacyFile].find(path => lstatSync(path, { throwIfNoEntry: false }));
  if (existing) {
    requireValue(lstatSync(existing).isFile(), 'Invalid observation archive ' + existing);
    return relative(process.cwd(), existing);
  }
  writeJson(file, row);
  return relative(process.cwd(), file);
}

function weekOf(timestamp) {
  const day = new Date(timestamp);
  day.setUTCHours(0, 0, 0, 0);
  day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 6) % 7);
  return day.toISOString().slice(0, 10);
}

function dateArg(value) {
  requireValue(/^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value && weekOf(value) === value,
  'Report dates must be start-of-week Mondays in UTC.');
  return value;
}

function choose(rows, key, field, supportsAll = false) {
  if (supportsAll && key === 'all') return rows;
  const row = rows.find(item => item.id === key);
  requireValue(row, 'Unknown or missing ' + field + ' ID.');
  return [row];
}

function profileMatches(left, right) {
  return ['id', 'engine', 'source', 'surface', 'model', 'market', 'language', 'searchMode', 'locationCode']
    .every(key => (left[key] ?? null) === (right[key] ?? null));
}

function readObservations(recordings) {
  return readdirSync(recordings, { withFileTypes: true })
    .filter(entry => entry.isFile() && /^[a-f0-9]{64}\.json$/.test(entry.name))
    .map(entry => {
      const pathname = join(recordings, entry.name);
      try {
        const sample = readJson(pathname);
        timestamp(sample.observedAt);
        id(sample.prompt?.id);
        nonempty(sample.prompt?.text, 'archived prompt text');
        id(sample.target?.id);
        requireValue(engines.has(sample.target.engine) && typeof sample.target.source === 'string', 'Invalid archived target.');
        requireValue(states.has(sample.state) && ['known', 'partial', 'unknown'].includes(sample.citationCoverage), 'Invalid archived capture state.');
        requireValue(sample.answer === null || typeof sample.answer === 'string', 'Invalid archived answer.');
        if (sample.state === 'observed') nonempty(sample.answer, 'archived answer');
        requireValue(Array.isArray(sample.citations) && sample.citations.every(value => normalizeUrl(value)), 'Invalid archived citation URL.');
        return { sample, file: relative(process.cwd(), pathname) };
      } catch {
        throw new Error('Invalid observation archive ' + pathname + '. Restore the saved JSON or correct its capture fields before reporting.');
      }
    })
    .sort((a, b) => Date.parse(a.sample.observedAt) - Date.parse(b.sample.observedAt) || a.file.localeCompare(b.file));
}

function visibleText(text) {
  return text.normalize('NFKC').toLowerCase()
    .replace(/^\s*\[[^\]]+\]:.+$/gm, '')
    .replace(/https?:\/\/[^\s<>)]+/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ')
    .replace(/[*_`~]/g, '').replace(/\s+/gu, ' ').trim();
}

function scoring(brands, sample) {
  const answer = visibleText(sample.answer || '');
  return brands.map(brand => {
    const mentioned = brand.aliases.some(alias => {
      const visibleAlias = visibleText(alias);
      if (!visibleAlias) return false;
      const escaped = visibleAlias.replace(/[.*+?^{}$()|[\]\\]/g, '\\$&');
      return new RegExp('(?<![\\p{L}\\p{N}])' + escaped + '(?![\\p{L}\\p{N}])', 'u').test(answer);
    });
    const cited = sample.citations.some(citation => {
      const hostname = new URL(citation).hostname.replace(/\.$/, '');
      return brand.domains.some(domain => hostname === domain || hostname.endsWith('.' + domain));
    });
    return {
      brand: brand.id,
      mentioned: sample.state === 'observed' ? mentioned : null,
      cited: sample.state === 'observed' && sample.citationCoverage === 'known' ? cited : null,
    };
  });
}

function report(config, observations, older, newer) {
  function summarize(prompt, target, week) {
    const matching = observations.filter(({ sample }) => sample.prompt.id === prompt.id
      && sample.prompt.text === prompt.text && profileMatches(sample.target, target)
      && weekOf(sample.observedAt) === week);
    const last = matching.at(-1);
    const best = matching.findLast(({ sample }) => sample.state === 'observed') ?? last;
    if (!best) return { state: 'missing' };
    const { sample, file } = best;
    return {
      state: sample.state,
      observedAt: sample.observedAt,
      actualModel: diagnostics(sample.diagnostics).actualModel ?? (target.source === 'manual' ? target.model : null),
      diagnostics: diagnostics(sample.diagnostics),
      citationCoverage: sample.citationCoverage,
      citations: sample.citations,
      brands: scoring(config.brands, sample),
      record: file,
      attempts: matching.length,
      ...(sample.reason ? { reason: sample.reason } : {}),
      ...(best !== last ? { latestAttempt: { state: last.sample.state, record: last.file } } : {}),
    };
  }

  return {
    olderWeekUtc: older,
    newerWeekUtc: newer,
    olderWeekComplete: Date.parse(older) + 7 * dayMs <= Date.now(),
    newerWeekComplete: Date.parse(newer) + 7 * dayMs <= Date.now(),
    evaluatedBrands: config.brands,
    results: config.targets.map(target => {
      const prompts = config.prompts.map(prompt => {
        const before = summarize(prompt, target, older);
        const after = summarize(prompt, target, newer);
        let comparisonReason = null;
        if (before.state !== 'observed' || after.state !== 'observed') comparisonReason = 'Both weeks need a completed matching sample.';
        else if (!before.actualModel || !after.actualModel) comparisonReason = 'The observed model identity is unknown.';
        else if (before.actualModel !== after.actualModel) comparisonReason = 'The observed models differ.';
        const comparable = comparisonReason === null;
        return {
          prompt: prompt.id,
          text: prompt.text,
          before,
          after,
          comparable,
          comparisonReason,
          changes: comparable ? config.brands.flatMap((brand, i) =>
            ['mentioned', 'cited'].flatMap(metric => {
              const from = before.brands[i][metric];
              const to = after.brands[i][metric];
              return from !== null && to !== null && from !== to ? [{ brand: brand.id, metric, from, to }] : [];
            })) : [],
        };
      });
      const denominators = side => ({
        planned: prompts.length,
        completed: prompts.filter(row => row[side].state === 'observed').length,
        knownCitations: prompts.filter(row => row[side].state === 'observed' && row[side].citationCoverage === 'known').length,
        brands: config.brands.map((brand, index) => ({
          brand: brand.id,
          mentioned: prompts.filter(row => row[side].brands?.[index]?.mentioned === true).length,
          cited: prompts.filter(row => row[side].brands?.[index]?.cited === true).length,
        })),
      });
      return { target, olderCoverage: denominators('before'), newerCoverage: denominators('after'), prompts };
    }),
  };
}

function reservation(file, observations, prompt, target) {
  const stat = lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return null;
  requireValue(stat.isFile(), 'Invalid request reservation ' + file);
  const ticket = readJson(file);
  if (states.has(ticket.state)) return ticket;
  const archived = observations.find(({ sample }) => sample.prompt.id === prompt.id && sample.prompt.text === prompt.text
    && profileMatches(sample.target, target) && sample.observedAt === ticket.observedAt);
  if (archived) return { ...ticket, state: archived.sample.state, record: archived.file };
  return { ...ticket, state: 'unresolved' };
}

const usage = [
  'prompt-tracker.mjs init <client> <config.json>',
  'prompt-tracker.mjs record <client> <prompt> <manual-target> <observation.json>',
  'prompt-tracker.mjs collect <client> <prompt|all> <target|all> [--retry <attempt-id> | --retest <attempt-id>] [--execute]',
  'prompt-tracker.mjs report <client> [<older-monday> <newer-monday>]',
].join('\n');

async function run([action, client, ...args]) {
  if (!action || action === '--help' || action === 'help') return usage;
  const argumentCounts = { init: [1], record: [3], collect: [2, 3, 4, 5], report: [0, 2] };
  requireValue(Object.hasOwn(argumentCounts, action) && argumentCounts[action].includes(args.length), usage);
  const root = directory(realpathSync('.'), ['.seo', 'clients', id(client), 'aeo', 'prompt-tracker'], action === 'init');
  const configFile = join(root, 'config.json');
  if (action === 'init') {
    const config = normalizeConfig(readJson(args[0]));
    requireValue(!lstatSync(configFile, { throwIfNoEntry: false }), 'This tracker already exists. Edit its config.json to update prompts or profiles.');
    protectHistory(realpathSync('.'));
    const recordings = directory(root, ['observations'], true);
    directory(root, ['requests'], true);
    writeJson(configFile, config, true);
    return { config: relative(process.cwd(), configFile), observations: relative(process.cwd(), recordings) };
  }

  requireValue(lstatSync(configFile, { throwIfNoEntry: false })?.isFile(), 'Run init or restore the local tracker config.json.');
  const config = normalizeConfig(readJson(configFile));
  const recordings = directory(root, ['observations'], false);
  if (action === 'record') {
    const [prompt] = choose(config.prompts, args[0], 'prompt');
    const [target] = choose(config.targets, args[1], 'target');
    requireValue(target.source === 'manual', 'Import against a manual target for the exact surface observed.');
    protectHistory(realpathSync('.'));
    return { record: capture(recordings, prompt, target, readJson(args[2])) };
  }

  if (action === 'report') {
    const newer = dateArg(args[1] ?? weekOf(Date.now()));
    const older = dateArg(args[0] ?? new Date(Date.parse(newer) - 7 * dayMs).toISOString().slice(0, 10));
    requireValue(older < newer, 'The older week must precede the newer week.');
    const observations = readObservations(recordings);
    return report(config, observations, older, newer);
  }

  const [promptId, targetId, ...options] = args;
  const { values: flags } = parseArgs({ args: options, options: {
    execute: { type: 'boolean' }, retry: { type: 'string' }, retest: { type: 'string' },
  } });
  const retryId = flags.retry === undefined ? null : id(flags.retry);
  const retestId = flags.retest === undefined ? null : id(flags.retest);
  requireValue(!(retryId && retestId), 'Choose a retry or a retest for this collection.');
  const selected = choose(config.targets, targetId, 'target', true);
  const manualTargets = selected.filter(target => target.source === 'manual').map(target => target.id);
  const paid = selected.filter(target => target.source !== 'manual');
  const jobs = choose(config.prompts, promptId, 'prompt', true)
    .flatMap(prompt => paid.map(target => ({ prompt, target, request: requestFor(target, prompt.text) })));
  requireValue(jobs.length <= 20, 'Select no more than 20 provider requests per batch.');
  const requests = directory(root, ['requests'], false);
  const week = weekOf(Date.now());
  const observations = readObservations(recordings);
  const plan = jobs.map(({ prompt, target, request }) => {
    const identity = [week, prompt, target];
    const originalTicket = join(requests, hash(identity) + '.json');
    const original = reservation(originalTicket, observations, prompt, target);
    const attempt = retestId ? [...identity, 'retest', retestId] : [...identity, retryId];
    const ticket = retryId || retestId ? join(requests, hash(attempt) + '.json') : originalTicket;
    const reserved = retryId || retestId ? reservation(ticket, observations, prompt, target) : original;
    const completed = observations.findLast(({ sample }) => sample.state === 'observed'
      && sample.prompt.id === prompt.id && sample.prompt.text === prompt.text
      && profileMatches(sample.target, target) && weekOf(sample.observedAt) === week);
    const fulfilled = completed ? { state: 'observed', record: completed.file } : null;
    const missingInitial = retryId && !original ? { state: 'initial-required' } : null;
    const prior = retestId ? reserved : fulfilled ?? reserved ?? missingInitial;
    return { prompt, target, request, ticket, prior };
  });
  const planned = {
    weekUtc: week,
    ...(retryId ? { retryId } : {}),
    ...(retestId ? { retestId } : {}),
    billableRequestsIfExecuted: plan.filter(job => !job.prior).length,
    records: plan.map(job => ({
      prompt: job.prompt.id, target: job.target.id, alreadyReserved: Boolean(job.prior),
      ...(job.prior ? { priorState: job.prior.state, record: job.prior.record } : {}),
    })),
    manualTargets,
  };
  if (!flags.execute) return planned;
  const credentials = plan.some(job => !job.prior) ? credentialsFromEnv() : null;
  protectHistory(realpathSync('.'));
  const results = [];
  let attempted = 0;
  for (const { prompt, target, request, ticket, prior } of plan) {
    const startedAt = new Date().toISOString();
    if (weekOf(startedAt) !== week) {
      process.exitCode = 2;
      results.push({ state: 'skipped', reason: 'The UTC week changed. Preview the new week before collecting.' });
      break;
    }
    if (prior) {
      if (prior.state !== 'observed') process.exitCode = 2;
      results.push({ prompt: prompt.id, target: target.id, state: 'already-requested', priorState: prior.state, record: prior.record });
      continue;
    }
    const pending = {
      observedAt: startedAt, weekUtc: week, prompt: prompt.id, target: target.id, state: 'requested',
      ...(retryId ? { retryId } : {}), ...(retestId ? { retestId } : {}),
    };
    try {
      writeJson(ticket, pending, true);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      process.exitCode = 2;
      results.push({ prompt: prompt.id, target: target.id, state: 'already-requested', reason: 'Another process reserved this attempt.' });
      continue;
    }
    attempted++;
    const sample = await collectSample(target, request, credentials);
    const observedAt = new Date().toISOString();
    const record = capture(recordings, prompt, target, sample, observedAt);
    writeJson(ticket, { ...pending, completedAt: observedAt, state: sample.state, record, diagnostics: diagnostics(sample.diagnostics) });
    if (sample.state !== 'observed') process.exitCode = 2;
    results.push({ prompt: prompt.id, target: target.id, state: sample.state, record, ...diagnostics(sample.diagnostics) });
  }
  return { weekUtc: week, attempted, results, manualTargets };

}

try {
  const output = await run(process.argv.slice(2));
  console.log(typeof output === 'string' ? output : JSON.stringify(output, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
