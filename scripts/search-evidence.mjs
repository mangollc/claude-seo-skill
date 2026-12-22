import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collectSearchEvidence, credentialsFromEnv, literalKeyword } from './dataforseo.mjs';

const usage = 'search-evidence.mjs <serp|keywords|backlinks> <request.json> [--execute]';

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function term(value, max) {
  check(typeof value === 'string' && value.trim() && Array.from(value).length <= max, 'Supply nonempty search terms within the endpoint limit.');
  return literalKeyword(value);
}

function locale(input) {
  check(Number.isInteger(input.locationCode) && input.locationCode > 0
    && typeof input.language === 'string' && /^[a-z]{2,3}(?:-[a-z]{2})?$/.test(input.language),
  'Provide a DataForSEO locationCode and language code.');
  return { location_code: input.locationCode, language_code: input.language };
}

export function buildRequest(action, input) {
  check(input && typeof input === 'object' && !Array.isArray(input), 'Provide a JSON request object.');
  if (action === 'serp') {
    const device = input.device ?? 'desktop';
    const depth = input.depth ?? 10;
    const aiOverview = input.aiOverview ?? false;
    check(['desktop', 'mobile'].includes(device), 'Choose desktop or mobile.');
    check([10, 20].includes(depth), 'Choose 10 or 20 results.');
    check(typeof aiOverview === 'boolean', 'Set aiOverview to true or false.');
    return {
      path: '/serp/google/organic/live/advanced',
      task: { keyword: term(input.query, 700), ...locale(input), device, depth, load_async_ai_overview: aiOverview },
    };
  }

  if (action === 'keywords') {
    check(Array.isArray(input.keywords) && input.keywords.length > 0 && input.keywords.length <= 20, 'Provide one to 20 keywords.');
    const keywords = [...new Set(input.keywords.map(value => {
      term(value, 80);
      check(value.trim().split(/\s+/).length <= 10, 'Keyword Overview allows up to 10 words per phrase.');
      return literalKeyword(value.trim().toLowerCase());
    }))];
    return {
      path: '/dataforseo_labs/google/keyword_overview/live',
      task: { keywords, ...locale(input), include_serp_info: false },
    };
  }

  if (action === 'backlinks') {
    check(typeof input.domain === 'string' && /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z](?:[a-z0-9-]*[a-z0-9])?$/i.test(input.domain)
      && input.domain.length <= 253 && input.domain.split('.').every(label => label.length <= 63), 'Provide a bare domain or subdomain.');
    return { path: '/backlinks/summary/live', task: { target: input.domain.toLowerCase() } };
  }

  throw new Error(usage);
}

function keywordValue(value) {
  return decodeURIComponent(value.replaceAll('+', ' ')).toLowerCase();
}

function keywordMetrics(item, keyword) {
  return {
    keyword,
    available: Boolean(item),
    metricUpdatedAt: item?.keyword_info?.last_updated_time ?? null,
    searchVolume: item?.keyword_info?.search_volume ?? null,
    monthlySearches: item?.keyword_info?.monthly_searches ?? null,
    paidCompetition: item?.keyword_info?.competition ?? null,
    cpc: item?.keyword_info?.cpc ?? null,
    keywordDifficulty: item?.keyword_properties?.keyword_difficulty ?? null,
    intent: item?.search_intent_info?.main_intent ?? null,
  };
}

function reduceResult(action, request, evidence) {
  if (evidence.state !== 'observed') return evidence;
  const { result, diagnostics } = evidence;
  if (action === 'serp') {
    if (!Array.isArray(result.items)) return { state: 'partial', reason: 'Missing SERP items', diagnostics };
    const items = result.items.filter(item => typeof item?.type === 'string');
    const partial = items.length !== result.items.length;
    const keep = new Set(['organic', 'people_also_ask', 'local_pack', 'knowledge_graph', 'ai_overview', 'featured_snippet', 'related_searches']);
    return {
      state: partial ? 'partial' : 'observed',
      ...(partial ? { reason: 'Some SERP items could not be read' } : {}),
      diagnostics,
      result: {
        providerDate: result.datetime ?? null,
        observedTypes: [...new Set(items.map(item => item.type))],
        items: items.filter(item => keep.has(item.type)),
      },
    };
  }

  if (action === 'keywords') {
    const rawItems = result.items === null && result.items_count === 0 ? [] : result.items;
    if (!Array.isArray(rawItems)) return { state: 'partial', reason: 'Missing keyword metrics', diagnostics };
    const items = rawItems.filter(item => typeof item?.keyword === 'string' && item.keyword.trim());
    const requested = request.task.keywords.map(keywordValue);
    const seen = new Set(items.map(item => item.keyword.toLowerCase()));
    const missing = requested.filter(keyword => !seen.has(keyword));
    const partial = items.length !== rawItems.length;
    return {
      state: partial ? 'partial' : 'observed',
      ...(partial ? { reason: 'Some keyword rows could not be read' } : {}),
      diagnostics,
      coverage: { requested: requested.length, returned: requested.length - missing.length, missing },
      result: [...items.map(item => keywordMetrics(item, item.keyword)), ...missing.map(keyword => keywordMetrics(null, keyword))],
    };
  }

  const count = value => Number.isInteger(value) && value >= 0 ? value : null;
  const backlinks = count(result.backlinks);
  const referring_domains = count(result.referring_domains);
  const complete = backlinks !== null && referring_domains !== null;
  return {
    state: complete ? 'observed' : 'partial',
    ...(complete ? {} : { reason: 'Provider returned incomplete backlink totals' }),
    diagnostics,
    result: {
      target: result.target ?? request.task.target,
      backlinks,
      referring_domains,
      referring_pages: count(result.referring_pages),
      first_seen: result.first_seen ?? null,
      lost_date: result.lost_date ?? null,
    },
  };
}

export async function gather(action, request, credentials) {
  return reduceResult(action, request, await collectSearchEvidence(request, credentials));
}

async function run([action, file, execute, ...extra]) {
  if (!action || ['help', '--help'].includes(action)) return usage;
  check(file && !extra.length && (execute === undefined || execute === '--execute'), usage);
  const text = readFileSync(file, 'utf8');
  let input;
  try {
    input = JSON.parse(text);
  } catch {
    throw new Error('The request file contains invalid JSON.');
  }
  const request = buildRequest(action, input);
  const scope = { source: 'dataforseo', endpoint: request.path, request: request.task };
  if (!execute) {
    return {
      ...scope,
      mode: 'preview',
      billableTasksIfExecuted: 1,
      ...(action === 'serp' ? { maximumResultPages: request.task.depth / 10, asynchronousOverviewRequested: request.task.load_async_ai_overview } : {}),
      ...(action === 'backlinks' ? { requiresBacklinksAccess: true } : {}),
    };
  }

  const evidence = await gather(action, request, credentialsFromEnv());
  if (evidence.state !== 'observed') process.exitCode = 2;
  return { ...scope, retrievedAt: new Date().toISOString(), ...evidence };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const output = await run(process.argv.slice(2));
    console.log(typeof output === 'string' ? output : JSON.stringify(output, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
