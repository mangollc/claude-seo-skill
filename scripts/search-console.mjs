import { lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const usage = 'search-console.mjs <compare|low-ctr|positions|landing-pages> <export folder or CSV> [<previous folder or CSV>] [--client <slug>] [--limit <rows>]';
const dayMs = 86400000;
const minimumRowsWithClicks = 10;
const minimumPeers = 5;
const clientParts = new Set(['config.json', 'keywords', 'technical', 'content', 'local', 'backlinks', 'aeo', 'competitors', 'quick-win', 'research', 'review', 'authority', 'reports']);
const keyColumns = new Map(Object.entries({
  'top queries': 'query', queries: 'query', query: 'query', 'search query': 'query',
  'top pages': 'page', pages: 'page', page: 'page', url: 'page', 'landing page': 'page',
  devices: 'device', device: 'device',
  date: 'date',
}));
const metricColumns = new Map(Object.entries({
  clicks: 'clicks', 'url clicks': 'clicks',
  impressions: 'impressions',
  ctr: 'ctr', 'url ctr': 'ctr', 'site ctr': 'ctr', 'average ctr': 'ctr',
  position: 'position', 'average position': 'position', 'avg. position': 'position',
}));

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function sum(rows, value) {
  return rows.reduce((total, row) => total + value(row), 0);
}

function round(value, digits = 2) {
  return value === null ? null : Math.round(value * 10 ** digits) / 10 ** digits + 0;
}

function parseCsv(text) {
  const rows = [];
  let cells = [''];
  let quoted = false;
  let line = 1;
  let start = 1;
  for (let at = text.startsWith('\uFEFF') ? 1 : 0; at < text.length; at += 1) {
    const char = text[at];
    if (char === '\n') line += 1;
    if (quoted && char === '"' && text[at + 1] === '"') {
      cells[cells.length - 1] += '"';
      at += 1;
    } else if (char === '"' && (quoted || cells.at(-1) === '')) quoted = !quoted;
    else if (quoted) cells[cells.length - 1] += char;
    else if (char === ',') cells.push('');
    else if (char === '\n') {
      rows.push({ line: start, cells });
      cells = [''];
      start = line;
    } else cells[cells.length - 1] += char;
  }
  check(!quoted, `Line ${start} opens a quotation mark and never closes it.`);
  return [...rows, { line: start, cells }].filter(row => row.cells.some(cell => cell.trim()));
}

// Search Console shows "~" or "-" for values that it does not report.
function number(cell, whole) {
  const text = cell.trim();
  if (/^(?:|[~–—-]+|n\/a|null)$/i.test(text)) return null;
  if (whole && /^\d{1,3}(?:[,.\s]\d{3})+$/.test(text)) return Number(text.replace(/\D/g, ''));
  check(whole ? /^\d+(?:\.0+)?$/.test(text) : /^\d+(?:[.,]\d+)?$/.test(text), `"${text}" is not a number that the helper can read.`);
  return Number(text.replace(',', '.'));
}

// An export with Compare on repeats each metric with a period name, such as "Last 28 days Clicks".
function readColumns(header) {
  const keys = {};
  const periods = new Map();
  header.forEach((name, index) => {
    const label = name.trim().toLowerCase().replace(/[_\s]+/g, ' ');
    if (keyColumns.has(label)) {
      keys[keyColumns.get(label)] ??= index;
      return;
    }
    const [, period, metric] = metricColumns.has(label) ? [name, '', metricColumns.get(label)]
      : name.trim().match(/^(.+) (clicks|impressions|ctr|position)$/i) ?? [];
    if (metric) periods.set(period, { ...periods.get(period), [metric.toLowerCase()]: index });
  });
  return { keys, periods };
}

function tableKind({ query, page, device, date }) {
  if (query !== undefined) return page === undefined ? 'queries' : 'queryPages';
  if (page !== undefined) return 'pages';
  if (device !== undefined) return 'devices';
  return date === undefined ? null : 'chart';
}

function periodLabels(periods) {
  const labels = [...periods.keys()];
  if (periods.has('') || labels.length < 2) return [''];
  const current = labels.filter(label => /^last \d/i.test(label));
  check(labels.length === 2 && current.length === 1,
    `The columns name the periods "${labels.join('" and "')}", so the helper cannot tell which one is current. Export each period on its own.`);
  return [current[0], labels.find(label => label !== current[0])];
}

function readRow({ line, cells }, width, keys, columns) {
  check(cells.length === width, `Line ${line} does not have one value for each column: ${cells.length} instead of ${width}.`);
  const metric = (name, whole) => {
    try {
      return columns[name] === undefined ? null : number(cells[columns[name]], whole);
    } catch (error) {
      throw new Error(`Line ${line}: ${error.message}`);
    }
  };
  return {
    ...Object.fromEntries(Object.entries(keys).map(([name, index]) => [name, cells[index].trim()])),
    clicks: metric('clicks', true),
    impressions: metric('impressions', true),
    position: metric('position', false) || null,
  };
}

function readTable(path) {
  const [header, ...lines] = parseCsv(readFileSync(path, 'utf8'));
  const names = header?.cells ?? [];
  const file = basename(path);
  if (/^filter,value$/i.test(names.map(name => name.trim()).join())) {
    return { kind: 'filters', file, now: lines.map(({ cells }) => cells.map(cell => cell.trim()).join(': ')) };
  }
  const { keys, periods } = readColumns(names);
  const kind = tableKind(keys);
  if (!kind) return null;
  const labels = periodLabels(periods);
  const [now, before = null] = labels.map(label => {
    const columns = periods.get(label) ?? {};
    for (const metric of ['clicks', 'impressions']) {
      check(metric in columns, `The column ${metric} is missing. Turn on all four metrics in the report and export again.`);
    }
    return lines.map(line => readRow(line, names.length, keys, columns));
  });
  return { kind, file, labels, now, before };
}

function listFiles(path) {
  const stat = statSync(path, { throwIfNoEntry: false });
  check(stat, `Nothing found at ${path}.`);
  if (!stat.isDirectory()) {
    check(/\.csv$/i.test(path), `${path} is not a CSV file. In Search Console, choose Export and then Download CSV. Unzip the download and give that folder.`);
    return [path];
  }
  const names = readdirSync(path).filter(name => /\.csv$/i.test(name) && !name.startsWith('.')).sort();
  check(names.length, `No CSV files found in ${path}. Unzip the download first.`);
  return names.map(name => join(path, name));
}

function readExport(path) {
  const tables = {};
  for (const file of listFiles(path)) {
    let table;
    try {
      table = readTable(file);
    } catch (error) {
      throw new Error(`${file}: ${error.message}`);
    }
    if (!table) continue;
    check(!tables[table.kind], `${tables[table.kind]?.file} and ${table.file} hold the same kind of table. Keep one export in each folder.`);
    tables[table.kind] = table;
  }
  check(Object.keys(tables).some(kind => kind !== 'filters'), `No Search Console table found in ${path}. The helper needs comma-separated files with English column names, so set Search Console to English and export again.`);
  return tables;
}

function names({ query, page }) {
  return { ...(query === undefined ? {} : { query }), ...(page === undefined ? {} : { page }) };
}

function keyOf(row) {
  return JSON.stringify(names(row));
}

// A row with no impressions is a row that Google did not report, so it is left out instead of counted as zero.
function isMeasured(row) {
  return row.impressions > 0 && row.clicks !== null && Object.values(names(row)).every(Boolean);
}

function combine(rows) {
  const placed = rows.filter(row => row.position !== null);
  const weight = sum(placed, row => row.impressions);
  return {
    clicks: sum(rows, row => row.clicks),
    impressions: sum(rows, row => row.impressions),
    position: weight ? sum(placed, row => row.impressions * row.position) / weight : null,
  };
}

// Rows that repeat a query or page, for example once for each device, become one row. A link to a section of a page (#)
// joins its page. Google counts an impression for each address in one result, so the clicks are added, and the address
// with the most impressions shows how often the page was seen.
function measuredRows(rows) {
  const single = [...Map.groupBy((rows ?? []).filter(isMeasured), keyOf).values()].map(group => ({ ...names(group[0]), ...combine(group) }));
  const whole = row => ({ ...row, page: row.page?.replace(/#.*$/, '') });
  return [...Map.groupBy(single, row => keyOf(whole(row))).values()].map(group => {
    const [main] = group.toSorted((a, b) => b.impressions - a.impressions);
    return { ...whole(main), clicks: sum(group, row => row.clicks) };
  });
}

function metrics(row) {
  return {
    clicks: row.clicks,
    impressions: row.impressions,
    ctrPercent: round(100 * row.clicks / row.impressions),
    position: round(row.position),
  };
}

function list(rows, limit) {
  return { total: rows.length, shown: Math.min(rows.length, limit), rows: rows.slice(0, limit) };
}

function positions(tables, limit) {
  const rows = measuredRows(tables.queries?.now);
  if (!rows.length) return { state: 'unmeasured', reason: 'The export has no query rows with impressions. Rows that hold both query and page give the position of a page, not of a query.' };
  const found = rows.filter(row => row.position >= 4 && row.position <= 20)
    .sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks);
  return {
    state: 'observed',
    rule: 'Average position from 4 to 20, most impressions first.',
    unmeasuredRows: tables.queries.now.filter(row => !isMeasured(row)).length,
    queries: list(found.map(row => ({ ...names(row), ...metrics(row) })), limit),
  };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function lowCtr(tables, limit) {
  const all = measuredRows(tables.pages?.now);
  if (!all.length) return { state: 'unmeasured', reason: 'The export has no page rows with impressions.' };
  const pages = all.filter(row => row.impressions >= 100 && row.position !== null);
  const ctr = row => row.clicks / row.impressions;
  const checked = pages.flatMap(row => {
    const peers = pages.filter(other => other !== row && Math.abs(other.position - row.position) <= row.position / 4);
    return peers.length < minimumPeers ? [] : [{ row, typical: median(peers.map(ctr)) }];
  });
  if (!checked.length) return { state: 'unmeasured', reason: `No page has ${minimumPeers} other pages with 100 impressions at a similar position.` };
  const low = checked.filter(({ row, typical }) => ctr(row) < typical / 2 && typical * row.impressions >= 10)
    .map(({ row, typical }) => ({
      ...names(row), ...metrics(row), typicalCtrPercent: round(100 * typical), missingClicks: round(typical * row.impressions - row.clicks, 0),
    }))
    .sort((a, b) => b.missingClicks - a.missingClicks);
  return {
    state: 'observed',
    rule: `CTR under half of the middle CTR of at least ${minimumPeers} other pages within 25% of the same position, where that middle CTR would bring at least 10 clicks. Only pages with 100 impressions count.`,
    pagesChecked: checked.length,
    pagesWithTooFewPeers: pages.length - checked.length,
    pagesUnder100Impressions: all.filter(row => row.impressions < 100).length,
    pages: list(low, limit),
  };
}

function landingPages(tables, limit) {
  const pairs = measuredRows(tables.queryPages?.now);
  if (!pairs.length) {
    return { state: 'unmeasured', reason: tables.queryPages ? 'The rows that hold both query and page have no impressions.'
      : 'This needs rows that hold both query and page. The Search Console download does not pair them, so use an export from the API, Looker Studio or a Sheets add-on.' };
  }
  const queries = [...Map.groupBy(pairs, row => row.query)];
  const found = queries.map(([query, pages]) => {
    const total = combine(pages);
    const counted = pages.filter(page => page.impressions >= total.impressions / 10 || (page.clicks > 0 && page.clicks >= total.clicks / 10))
      .sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks);
    return {
      query,
      clicks: total.clicks,
      impressionsOnOtherPages: sum(counted.slice(1), page => page.impressions),
      pages: counted.map(page => ({ page: page.page, ...metrics(page), impressionSharePercent: round(100 * page.impressions / total.impressions, 1) })),
    };
  }).filter(entry => entry.pages.length > 1).sort((a, b) => b.impressionsOnOtherPages - a.impressionsOnOtherPages);
  return {
    state: 'observed',
    rule: 'Queries with at least two pages that each have 10% of the impressions or clicks. Each page counts its own impressions, so one search can count for several pages.',
    queriesChecked: queries.length,
    queries: list(found, limit),
  };
}

function periodOf(tables, side) {
  const label = Object.values(tables).find(table => table.before)?.labels[side === 'now' ? 0 : 1];
  // A chart with two periods has one date column, so its dates cannot be right for both.
  const dates = label ? [] : (tables.chart?.[side] ?? []).map(row => row.date).sort();
  const times = dates.map(date => (/^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(date) : NaN));
  const daily = times.some((time, index) => time - times[index - 1] === dayMs);
  const known = daily && times.every(Number.isFinite);
  const labelDays = Number(label?.match(/^(?:last|previous) (\d+) days$/i)?.[1]) || null;
  return {
    ...(label ? { label } : {}),
    from: known ? dates[0] : null,
    to: known ? dates.at(-1) : null,
    days: known ? (times.at(-1) - times[0]) / dayMs + 1 : labelDays,
    filters: tables.filters?.now ?? null,
  };
}

function dateProblems(now, before) {
  const overlap = (Date.parse(before.to) - Date.parse(now.from)) / dayMs + 1;
  const weekday = period => new Date(period.from).getUTCDay();
  const sameLength = now.days === before.days;
  return [
    overlap > 0 && `The periods overlap. Days in both: ${overlap}.`,
    !sameLength && `The current period has ${now.days} days and the previous one has ${before.days}.`,
    sameLength && now.days % 7 > 0 && weekday(now) !== weekday(before) && 'The periods do not hold the same weekdays. Use periods of 28 days.',
  ].filter(Boolean);
}

function filterProblems(now, before) {
  const relevant = period => period.filters.filter(filter => !/^(?:date|date range|time range):/i.test(filter))
    .map(filter => filter.replace(/^(search type: web) \(text-based\)$/i, '$1'));
  const [current, previous] = [relevant(now), relevant(before)];
  return [
    ...current.filter(filter => !previous.includes(filter)).map(filter => `Only the current export has the filter "${filter}".`),
    ...previous.filter(filter => !current.includes(filter)).map(filter => `Only the previous export has the filter "${filter}".`),
  ];
}

function likeForLike(now, before) {
  if (now.label) {
    const same = now.days && now.days === before.days && now.days % 7 === 0;
    return same ? { answer: 'yes', reasons: [] }
      : { answer: 'unverified', reasons: [`The export names its periods "${now.label}" and "${before.label}", so the helper cannot compare their length and weekdays.`] };
  }
  const dated = now.from && before.from;
  check(!dated || now.from >= before.from, 'The first export is older than the second one. Give the current export first.');
  const filtered = now.filters && before.filters;
  const problems = [...(dated ? dateProblems(now, before) : []), ...(filtered ? filterProblems(now, before) : [])];
  if (problems.length) return { answer: 'no', reasons: problems };
  const unknown = [
    ...(dated ? [] : ['The dates are unknown, because both exports need a chart file with one row for each day.']),
    ...(filtered ? [] : ['The filters are unknown, because both exports need a Filters file.']),
  ];
  return { answer: unknown.length ? 'unverified' : 'yes', reasons: unknown };
}

function change(now, before) {
  const [current, previous] = [metrics(now), metrics(before)];
  const percent = (value, base) => (base ? round(100 * (value - base) / base) : null);
  return {
    clicks: current.clicks,
    clicksBefore: previous.clicks,
    clickChange: current.clicks - previous.clicks,
    clickChangePercent: percent(current.clicks, previous.clicks),
    // Clicks arrive at random, so a difference this small can appear without a cause.
    mayBeChance: Math.abs(current.clicks - previous.clicks) <= 2 * Math.sqrt(current.clicks + previous.clicks),
    impressions: current.impressions,
    impressionsBefore: previous.impressions,
    impressionChangePercent: percent(current.impressions, previous.impressions),
    ctrPercent: current.ctrPercent,
    ctrPercentBefore: previous.ctrPercent,
    position: current.position,
    positionBefore: previous.position,
  };
}

function siteTotals(now, before, periods, file) {
  const daily = (value, period) => (period.days ? round(value / period.days) : null);
  return {
    state: 'observed',
    from: file,
    ...change(now, before),
    clicksPerDay: daily(now.clicks, periods.current),
    clicksPerDayBefore: daily(before.clicks, periods.previous),
    impressionsPerDay: daily(now.impressions, periods.current),
    impressionsPerDayBefore: daily(before.impressions, periods.previous),
  };
}

// Finds the slope b that fits clicks = impressions x constant x position^b best across all rows (Poisson regression).
function fitSlope(rows) {
  const placed = rows.filter(row => row.position !== null);
  const clicked = placed.filter(row => row.clicks > 0).length;
  if (clicked < minimumRowsWithClicks) {
    return { slope: null, reason: `Rows with clicks and a position: ${clicked}. The helper needs ${minimumRowsWithClicks} to see how CTR changes with position.` };
  }
  const mean = weight => sum(placed, row => weight(row) * Math.log(row.position)) / sum(placed, weight);
  const target = mean(row => row.clicks);
  const expected = slope => mean(row => row.impressions * row.position ** slope);
  let [low, high] = [-5, 0];
  if (target <= expected(low) || target >= expected(high)) {
    return { slope: null, reason: 'In these rows, CTR does not fall steadily as the position gets worse.' };
  }
  for (let step = 0; step < 50; step += 1) {
    const middle = (low + high) / 2;
    if (expected(middle) < target) low = middle;
    else high = middle;
  }
  return { slope: high };
}

// Splits a click change in three steps: impressions, then position, then CTR. It starts from the period with more
// impressions. Otherwise a page that gains many low-ranking impressions gets parts far larger than its own clicks.
export function splitChange(before, now, slope) {
  if (now.impressions > before.impressions) {
    return Object.fromEntries(Object.entries(splitChange(now, before, slope)).map(([part, value]) => [part, 0 - value]));
  }
  const kept = before.clicks * now.impressions / before.impressions;
  const fromImpressions = kept - before.clicks;
  if (slope === null || before.position === null || now.position === null) return { fromImpressions, fromPositionOrCtr: now.clicks - kept };
  const moved = kept * (now.position / before.position) ** slope;
  return { fromImpressions, fromPosition: moved - kept, fromCtr: now.clicks - moved };
}

function addParts(parts) {
  const fields = ['fromImpressions', 'fromPosition', 'fromCtr', 'fromPositionOrCtr'].filter(field => parts.some(part => field in part));
  return Object.fromEntries(fields.map(field => [field, round(sum(parts, part => part[field] ?? 0), 1)]));
}

function ranked(rows, direction) {
  return rows.filter(row => row.clickChange * direction > 0)
    .sort((a, b) => (b.clickChange - a.clickChange) * direction || b.clicksBefore - a.clicksBefore || (keyOf(a) < keyOf(b) ? -1 : 1));
}

function unpaired(rows, others) {
  return rows.filter(row => !others.has(keyOf(row)))
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)
    .map(row => ({ ...names(row), ...metrics(row) }));
}

function compareRows(name, now, before, site, limit) {
  const [later, earlier] = [now, before].map(rows => new Map(rows.map(row => [keyOf(row), row])));
  const pairs = now.filter(row => earlier.has(keyOf(row))).map(row => [row, earlier.get(keyOf(row))]);
  if (!pairs.length) return { state: 'unmeasured', reason: `No ${name} row is in both periods.` };
  const { slope, reason } = fitSlope([...now, ...before]);
  const parts = pairs.map(([row, old]) => splitChange(old, row, slope));
  const rows = pairs.map(([row, old], index) => ({ ...names(row), ...change(row, old), ...addParts([parts[index]]) }));
  const share = (found, clicks) => (clicks ? round(100 * sum(found, row => row.clicks) / clicks) : null);
  return {
    state: 'observed',
    clicksInRowsPercent: share(now, site.clicks),
    clicksInRowsPercentBefore: share(before, site.clicksBefore),
    rowsInBoth: { rows: pairs.length, ...change(combine(pairs.map(([row]) => row)), combine(pairs.map(([, old]) => old))), ...addParts(parts) },
    positionEffect: slope === null ? { state: 'unmeasured', reason }
      : { state: 'observed', ctrFallPercentWhenPositionDoubles: round(100 * (1 - 2 ** slope), 0) },
    drops: list(ranked(rows, -1), limit),
    gains: list(ranked(rows, 1), limit),
    onlyInCurrent: list(unpaired(now, earlier), limit),
    onlyInPrevious: list(unpaired(before, later), limit),
  };
}

// The rows of a chart or device table have no query or page, so they become one row: the site total.
function periodRows(tables, side) {
  return Object.fromEntries(['chart', 'devices', 'queries', 'pages', 'queryPages'].map(kind => [kind, measuredRows(tables[kind]?.[side])]));
}

function compare(current, limit, second) {
  const holdsTwo = tables => Object.values(tables).some(table => table.before);
  if (second) check(!holdsTwo(current) && !holdsTwo(second), 'One export already holds two periods. Give that export on its own, or give two exports of one period each.');
  else check(holdsTwo(current), 'Give two exports, the current period first, or one export that was made with Compare on.');
  const [previous, side] = second ? [second, 'now'] : [current, 'before'];
  const periods = { current: periodOf(current, 'now'), previous: periodOf(previous, side) };
  const comparable = likeForLike(periods.current, periods.previous);
  const [now, before] = [periodRows(current, 'now'), periodRows(previous, side)];
  const source = ['chart', 'devices'].find(kind => now[kind].length && before[kind].length);
  const totals = source ? siteTotals(now[source][0], before[source][0], periods, current[source].file)
    : { state: 'unmeasured', reason: 'Site totals need the chart or device file of both periods. Query and page rows do not add up to the site total.' };
  const tables = {
    queries: compareRows('query', now.queries, before.queries, totals, limit),
    pages: compareRows('page', now.pages, before.pages, totals, limit),
    ...(now.queryPages.length && before.queryPages.length ? { queryPages: compareRows('query and page', now.queryPages, before.queryPages, totals, limit) } : {}),
  };
  const states = [totals, ...Object.values(tables)].map(section => section.state === 'observed');
  return {
    ...(states.some(Boolean) ? { state: states.every(Boolean) ? 'observed' : 'partial' }
      : { state: 'unmeasured', reason: 'Nothing could be compared. Each part gives its reason.' }),
    rule: 'Rows in both periods are compared. Each click change is split into impressions, then position, then CTR, and the parts add up to the change. The line between position and CTR is an estimate from these rows.',
    periods,
    likeForLike: comparable,
    totals,
    ...tables,
  };
}

const actions = { compare, 'low-ctr': lowCtr, positions, 'landing-pages': landingPages };

function isFolder(path) {
  return Boolean(lstatSync(path, { throwIfNoEntry: false })?.isDirectory());
}

function slugOf(name) {
  return name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/[\s-]+/g, '-');
}

// Follows the client folder rules in skills/seo-keywords/rules/client-setup.md.
function clientFolder(slug) {
  check(slug.length <= 60 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug), 'Give the client slug, for example --client joes-plumbing-co.');
  const folder = join('.seo', 'clients', slug);
  const older = (isFolder('Clients') ? readdirSync('Clients') : []).filter(name => slugOf(name) === slug).map(name => join('Clients', name))
    .filter(path => isFolder(path) && readdirSync(path).some(name => clientParts.has(name)));
  if (['.seo', join('.seo', 'clients'), folder].every(isFolder)) {
    return { folder, ...(older.length ? { clientNote: `This client also has an older folder, ${older.join(' and ')}. Nothing was changed there.` } : {}) };
  }
  check(older.length < 2, `More than one client folder fits ${slug}: ${older.join(', ')}.`);
  check(older.length, `No client folder found for ${slug}. Set up the client first, or leave out --client.`);
  return { folder: older[0] };
}

// Puts each row on one line. JSON text has line breaks only between values, so this cannot change a value.
function toText(output) {
  return JSON.stringify(output, null, 2).replace(/\{[^{}[\]]*\}/g, row => row.replace(/\n\s*/g, ' '));
}

function save({ folder, ...note }, output) {
  const target = join(folder, 'search-console');
  mkdirSync(target, { recursive: true, mode: 0o700 });
  check(isFolder(target), `The client needs a real folder at ${target}.`);
  const savedTo = join(target, `${output.calculatedAt.replace(/[:.]/g, '-')}-${output.action}.json`);
  const saved = { ...output, ...note, savedTo };
  writeFileSync(savedTo, toText(saved) + '\n', { flag: 'wx', mode: 0o600 });
  return saved;
}

function run(args) {
  const { values, positionals: [action, path, previousPath, ...extra] } = parseArgs({
    args,
    allowPositionals: true,
    options: { client: { type: 'string' }, limit: { type: 'string', default: '10' }, help: { type: 'boolean' } },
  });
  if (!action || action === 'help' || values.help) return usage;
  check(Object.hasOwn(actions, action) && path && !extra.length && (action === 'compare' || !previousPath), usage);
  check(/^[1-9]\d{0,3}$/.test(values.limit), 'Set --limit to a whole number from 1 to 9999.');
  const client = values.client === undefined ? null : clientFolder(values.client);
  const tables = readExport(path);
  const output = {
    source: 'search-console-export',
    action,
    input: previousPath ? [path, previousPath] : [path],
    calculatedAt: new Date().toISOString(),
    ...(action === 'compare' ? {} : { period: periodOf(tables, 'now') }),
    ...actions[action](tables, Number(values.limit), previousPath && readExport(previousPath)),
  };
  if (output.state === 'unmeasured') {
    process.exitCode = 2;
    return output;
  }
  return client ? save(client, output) : output;
}

// Node gives this file its real path, so a path through a linked folder must be resolved first.
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const output = run(process.argv.slice(2));
    console.log(typeof output === 'string' ? output : toText(output));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
