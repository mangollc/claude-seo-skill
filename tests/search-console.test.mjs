import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { splitChange } from '../scripts/search-console.mjs';

const plugin = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const script = join(plugin, 'scripts', 'search-console.mjs');
const fixture = name => join(plugin, 'tests', 'fixtures', 'search-console', name);
const queryHeader = 'Top queries,Clicks,Impressions,CTR,Position\n';
const pageHeader = 'Top pages,Clicks,Impressions,CTR,Position\n';
const site = 'https://northstar.example';

function workspace(t, files = {}) {
  const cwd = mkdtempSync(join(tmpdir(), 'search-console-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(cwd, name)), { recursive: true });
    writeFileSync(join(cwd, name), text);
  }
  return cwd;
}

function cli(cwd, ...args) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });
  let output;
  try { output = JSON.parse(result.stdout); } catch { output = null; }
  return { ...result, output };
}

function measured(cwd, ...args) {
  const result = cli(cwd, ...args);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.output;
}

function chart(from, days, step = 1) {
  const dates = Array.from({ length: days }, (_, index) => new Date(Date.parse(from) + index * step * 86400000).toISOString().slice(0, 10));
  return ['Date,Clicks,Impressions,CTR,Position', ...dates.map(date => date + ',10,100,10%,5'), ''].join('\n');
}

function filters(...rows) {
  return ['Filter,Value', 'Search type,Web', ...rows, ''].join('\n');
}

function refused(cwd, args, message) {
  const result = cli(cwd, ...args);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, message);
}

test('positions lists the queries between 4 and 20, most impressions first', () => {
  const output = measured(plugin, 'positions', fixture('current'));
  assert.equal(output.state, 'observed');
  assert.deepEqual(output.queries, {
    total: 7,
    shown: 7,
    rows: [
      { query: 'stock count sheet', clicks: 40, impressions: 1000, ctrPercent: 4, position: 6 },
      { query: 'handheld scanner', clicks: 28, impressions: 700, ctrPercent: 4, position: 6 },
      { query: 'barcode basics', clicks: 18, impressions: 600, ctrPercent: 3, position: 8 },
      { query: 'inventory checklist', clicks: 30, impressions: 500, ctrPercent: 6, position: 4 },
      { query: 'inventory software pricing', clicks: 24, impressions: 500, ctrPercent: 4.8, position: 5 },
      { query: 'label printer comparison', clicks: 10, impressions: 500, ctrPercent: 2, position: 4 },
      { query: 'barcode label sizes', clicks: 9, impressions: 300, ctrPercent: 3, position: 8 },
    ],
  });
});

test('positions includes exactly 4 and exactly 20 and nothing outside them', t => {
  const cwd = workspace(t, { 'Queries.csv': queryHeader + 'above,1,100,1%,3.99\nfirst,1,100,1%,4\nlast,1,90,1%,20\nbelow,1,80,1%,20.01\n' });
  assert.deepEqual(measured(cwd, 'positions', 'Queries.csv').queries.rows.map(row => row.query), ['first', 'last']);
});

test('the same rows read the same from Google, spreadsheet and API style files', t => {
  const cwd = workspace(t, {
    'google.csv': queryHeader + '"label ""maker"", cheap",12,"1,200",1%,6.5\n',
    'looker.csv': '\uFEFF"Search query",Url Clicks,Impressions,URL CTR,Average Position\r\n"label ""maker"", cheap",12,1.200,"1,00 %","6,5"\r\n',
    'api.csv': 'query,clicks,impressions,ctr,average_position\n"label ""maker"", cheap",12.0,1200,0.01,6.5',
  });
  for (const file of ['google.csv', 'looker.csv', 'api.csv']) {
    assert.deepEqual(measured(cwd, 'positions', file).queries.rows,
      [{ query: 'label "maker", cheap', clicks: 12, impressions: 1200, ctrPercent: 1, position: 6.5 }], file);
  }
});

test('values that Google does not report stay unmeasured and never become zero', t => {
  const cwd = workspace(t, {
    'Queries.csv': queryHeader + 'measured zero,0,400,0%,9\nhidden clicks,~,300,~,8\nhidden row,-,-,-,-\nexported as zeros,0,0,0%,0\nempty,,,,\n,5,500,1%,5\n',
  });
  const output = measured(cwd, 'positions', 'Queries.csv');
  assert.deepEqual(output.queries.rows, [{ query: 'measured zero', clicks: 0, impressions: 400, ctrPercent: 0, position: 9 }]);
  assert.equal(output.unmeasuredRows, 5);
});

test('an export without query rows gives no query result and exit code 2', t => {
  const cwd = workspace(t, { 'Queries.csv': queryHeader });
  for (const input of [fixture('current/Pages.csv'), 'Queries.csv']) {
    const result = cli(cwd, 'positions', input);
    assert.equal(result.status, 2, input);
    assert.equal(result.output.state, 'unmeasured');
    assert.match(result.output.reason, /quer/i);
    assert.equal('queries' in result.output, false);
  }
});

test('values that cannot be read stop the run with the file and the line', t => {
  const cwd = workspace(t, {
    'words.csv': queryHeader + 'fine,1,100,1%,4\n"two\nlines",1,100,1%,4\nbroken,1,many,1%,4\n',
    'negative.csv': queryHeader + 'broken,-3,100,1%,4\n',
    'shifted.csv': queryHeader + 'labels, 5,1,100,0.01,4\n',
    'open.csv': queryHeader + '"never closed,1,100,1%,4\n',
  });
  refused(cwd, ['positions', 'words.csv'], /words\.csv.*line 5.*many/i);
  refused(cwd, ['positions', 'negative.csv'], /negative\.csv.*line 2.*-3/i);
  refused(cwd, ['positions', 'shifted.csv'], /shifted\.csv.*line 2/i);
  refused(cwd, ['positions', 'open.csv'], /open\.csv.*line 2.*quot/i);
});

test('files that cannot be used are explained', t => {
  const cwd = workspace(t, {
    'export.zip': 'PK',
    'export.xlsx': 'PK',
    'german.csv': 'Häufigste Suchanfragen,Klicks,Impressionen,CTR,Position\nscanner,1,100,1%,4\n',
    'no-clicks.csv': 'Top queries,Impressions,CTR,Position\nscanner,100,1%,4\n',
    'twice/Queries.csv': queryHeader + 'scanner,1,100,1%,4\n',
    'twice/Queries (1).csv': queryHeader + 'scanner,2,200,1%,4\n',
    'empty/notes.txt': 'nothing here',
    'only-filters/Filters.csv': filters(),
  });
  refused(cwd, ['positions', 'missing'], /missing/);
  refused(cwd, ['positions', 'export.zip'], /unzip/i);
  refused(cwd, ['positions', 'export.xlsx'], /export\.xlsx.*CSV/);
  refused(cwd, ['positions', 'german.csv'], /german\.csv.*English/is);
  refused(cwd, ['positions', 'no-clicks.csv'], /no-clicks\.csv.*Clicks/i);
  refused(cwd, ['positions', 'twice'], /Queries \(1\)\.csv.*Queries\.csv/);
  refused(cwd, ['positions', 'empty'], /empty/);
  refused(cwd, ['positions', 'only-filters'], /only-filters/);
  refused(cwd, ['positions', fixture('current'), fixture('previous')], /search-console\.mjs/);
  refused(cwd, ['positions'], /search-console\.mjs/);
  refused(cwd, ['unknown', 'twice'], /search-console\.mjs/);
});

test('unusual names in the header and in the rows do not change the result', t => {
  const query = '{"a": [1]} { b ] "c"';
  const cwd = workspace(t, {
    'api.csv': `query,constructor,__proto__ clicks,clicks,impressions,ctr,position\n"${query.replaceAll('"', '""')}",x,9,1,100,0.01,4\n`,
  });
  assert.deepEqual(measured(cwd, 'positions', 'api.csv').queries.rows, [{ query, clicks: 1, impressions: 100, ctrPercent: 1, position: 4 }]);
});

test('a folder may hold the other export files and hidden macOS copies', t => {
  const cwd = workspace(t, {
    'export/Queries.csv': queryHeader + 'scanner,1,100,1%,4\n',
    'export/._Queries.csv': 'Mac OS X ","attributes',
    'export/Countries.csv': 'Country,Clicks,Impressions,CTR,Position\nUnited States,1,100,1%,4\n',
    'export/Search appearance.csv': 'Search Appearance,Clicks,Impressions,CTR,Position\n',
  });
  assert.equal(measured(cwd, 'positions', 'export').queries.total, 1);
});

test('rows that repeat a query for each device become one row', t => {
  const cwd = workspace(t, { 'api.csv': 'query,device,clicks,impressions,ctr,position\nscanner,MOBILE,2,300,0.0067,10\nscanner,DESKTOP,4,100,0.04,6\n' });
  assert.deepEqual(measured(cwd, 'positions', 'api.csv').queries.rows, [{ query: 'scanner', clicks: 6, impressions: 400, ctrPercent: 1.5, position: 9 }]);
});

test('positions does not take the position of one page for the position of the query', t => {
  const cwd = workspace(t, { 'api.csv': `query,page,clicks,impressions,ctr,position\nnorthstar,${site}/,500,1000,0.5,1.1\nnorthstar,${site}/about,1,900,0.001,6\n` });
  const result = cli(cwd, 'positions', 'api.csv');
  assert.equal(result.status, 2);
  assert.equal(result.output.state, 'unmeasured');
  assert.match(result.output.reason, /position of a page/);
});

test('compare takes the totals of both periods from the chart files', () => {
  const output = measured(plugin, 'compare', fixture('current'), fixture('previous'));
  assert.equal(output.state, 'observed');
  assert.deepEqual(output.periods.current, {
    from: '2026-11-02', to: '2026-11-29', days: 28, filters: ['Search type: Web (text-based)', 'Date: Nov 2, 2026-Nov 29, 2026'],
  });
  assert.equal(output.periods.previous.from, '2026-10-05');
  assert.deepEqual(output.likeForLike, { answer: 'yes', reasons: [] });
  assert.ok(output.rule);
  assert.deepEqual(output.totals, {
    state: 'observed', from: 'Chart.csv',
    clicks: 648, clicksBefore: 800, clickChange: -152, clickChangePercent: -19,
    impressions: 9000, impressionsBefore: 10000, impressionChangePercent: -10,
    ctrPercent: 7.2, ctrPercentBefore: 8, position: 6.53, positionBefore: 5.5, mayBeChance: false,
    clicksPerDay: 23.14, clicksPerDayBefore: 28.57, impressionsPerDay: 321.43, impressionsPerDayBefore: 357.14,
  });
});

test('compare splits the click change of the pages into impressions, position and CTR', () => {
  const { pages } = measured(plugin, 'compare', fixture('current'), fixture('previous'));
  assert.deepEqual(pages.rowsInBoth, {
    rows: 12, clicks: 656, clicksBefore: 804, clickChange: -148, clickChangePercent: -18.41,
    impressions: 10400, impressionsBefore: 11900, impressionChangePercent: -12.61,
    ctrPercent: 6.31, ctrPercentBefore: 6.76, position: 4.64, positionBefore: 5.02, mayBeChance: false,
    fromImpressions: -64, fromPosition: -4, fromCtr: -80,
  });
  assert.deepEqual(pages.positionEffect, { state: 'observed', ctrFallPercentWhenPositionDoubles: 50 });
  assert.equal(pages.clicksInRowsPercent, 102.47);
  assert.equal(pages.clicksInRowsPercentBefore, 101.75);
  const parts = ({ page, clickChange, fromImpressions, fromPosition, fromCtr }) => [page.slice(site.length), clickChange, fromImpressions, fromPosition, fromCtr];
  assert.deepEqual(pages.drops.rows.map(parts), [
    ['/guides/stock-count', -60, -60, 0, 0],
    ['/guides/inventory-checklist', -40, 0, 0, -40],
    ['/compare/label-printers', -40, 0, 0, -40],
    ['/guides/barcode-basics', -40, -12, -24, -4],
  ]);
  assert.deepEqual(pages.gains.rows.map(parts), [
    ['/tools/handheld-scanners', 28, 8, 20, 0],
    ['/blog/label-sizes', 4, 0, 0, 4],
  ]);
  assert.deepEqual(pages.gains.rows.map(row => row.mayBeChance), [false, true]);
});

test('compare gives the same result by query', () => {
  const { queries } = measured(plugin, 'compare', fixture('current'), fixture('previous'));
  assert.deepEqual(queries.rowsInBoth, {
    rows: 10, clicks: 339, clicksBefore: 433, clickChange: -94, clickChangePercent: -21.71,
    impressions: 5500, impressionsBefore: 6600, impressionChangePercent: -16.67,
    ctrPercent: 6.16, ctrPercentBefore: 6.56, position: 4.91, positionBefore: 5.21, mayBeChance: false,
    fromImpressions: -48, fromPosition: -6, fromCtr: -40,
  });
  assert.equal(queries.clicksInRowsPercent, 53.09);
  assert.deepEqual(queries.drops.rows[1], {
    query: 'barcode basics', clicks: 18, clicksBefore: 48, clickChange: -30, clickChangePercent: -62.5,
    impressions: 600, impressionsBefore: 800, impressionChangePercent: -25,
    ctrPercent: 3, ctrPercentBefore: 6, position: 8, positionBefore: 4, mayBeChance: false,
    fromImpressions: -12, fromPosition: -18, fromCtr: 0,
  });
});

test('a row that is in one period only gets no change value', () => {
  const { pages, queries } = measured(plugin, 'compare', fixture('current'), fixture('previous'));
  assert.deepEqual(pages.onlyInCurrent.rows, [{ page: site + '/tools/rfid-readers', clicks: 8, impressions: 800, ctrPercent: 1, position: 24 }]);
  assert.deepEqual(pages.onlyInPrevious.rows, [{ page: site + '/blog/trade-show-recap', clicks: 10, impressions: 500, ctrPercent: 2, position: 12 }]);
  assert.equal(queries.onlyInCurrent.rows[0].query, 'rfid reader');
  assert.equal(queries.onlyInPrevious.rows[0].query, 'trade show booth ideas');
});

test('one export with Compare on gives the same numbers as two exports', () => {
  const pair = measured(plugin, 'compare', fixture('current'), fixture('previous'));
  const single = measured(plugin, 'compare', fixture('comparison'));
  assert.deepEqual(single.pages, pair.pages);
  assert.deepEqual(single.queries, pair.queries);
  assert.deepEqual(single.totals, { ...pair.totals, from: 'Devices.csv' });
  assert.deepEqual(single.likeForLike, { answer: 'yes', reasons: [] });
  assert.deepEqual(single.periods.current, { label: 'Last 28 days', from: null, to: null, days: 28, filters: ['Search type: Web', 'Date: Last 28 days'] });
  assert.equal(single.periods.previous.label, 'Previous 28 days');
  assert.deepEqual(measured(plugin, 'positions', fixture('comparison')).queries, measured(plugin, 'positions', fixture('current')).queries);
});

test('compare says when two exports are not like for like', t => {
  const usa = 'Country,United States';
  const cases = [
    ['a year apart', { chart: chart('2026-11-02', 28) }, { chart: chart('2025-11-03', 28) }, 'yes'],
    ['different length', { chart: chart('2026-10-01', 31) }, { chart: chart('2026-09-03', 28) }, 'no', /31 days.*28/],
    ['overlap and different length', { chart: chart('2026-10-01', 31) }, { chart: chart('2026-09-10', 28) }, 'no', /overlap.*7\..*31 days/],
    ['overlap', { chart: chart('2026-11-02', 28) }, { chart: chart('2026-10-19', 28) }, 'no', /overlap.*14/],
    ['a day without data', { chart: chart('2026-11-02', 28).replace(/2026-11-10.*\n/, '') }, { chart: chart('2026-10-05', 28) }, 'yes'],
    ['whole weeks from another weekday', { chart: chart('2026-11-02', 28) }, { chart: chart('2026-10-04', 28) }, 'yes'],
    ['other weekdays', { chart: chart('2026-11-01', 30) }, { chart: chart('2026-10-02', 30) }, 'no', /weekday/],
    ['other filter', { chart: chart('2026-11-02', 28), filters: filters(usa) }, { chart: chart('2026-10-05', 28) }, 'no', /current.*Country: United States/],
    ['filter only before', { chart: chart('2026-11-02', 28) }, { chart: chart('2026-10-05', 28), filters: filters(usa) }, 'no', /previous.*Country: United States/],
    ['date filter under another name', { chart: chart('2026-11-02', 28), filters: filters('Date range,November') }, { chart: chart('2026-10-05', 28), filters: filters('Date range,October') }, 'yes'],
    ['no filter file', { chart: chart('2026-11-02', 28), filters: null }, { chart: chart('2026-10-05', 28) }, 'unverified', /filter/i],
    ['no chart file', { chart: null }, { chart: chart('2026-10-05', 28) }, 'unverified', /dates/i],
    ['one row in the chart', { chart: chart('2026-11-01', 1) }, { chart: chart('2026-10-01', 1) }, 'unverified', /dates/i],
    ['weekly chart', { chart: chart('2026-11-02', 4, 7) }, { chart: chart('2026-10-05', 4, 7) }, 'unverified', /dates/i],
  ];
  for (const [name, current, previous, answer, reason] of cases) {
    const files = { 'now/Queries.csv': queryHeader + 'scanner,1,100,1%,4\n', 'before/Queries.csv': queryHeader + 'scanner,1,100,1%,4\n' };
    for (const [folder, side] of [['now', current], ['before', previous]]) {
      if (side.chart) files[folder + '/Chart.csv'] = side.chart;
      if (side.filters !== null) files[folder + '/Filters.csv'] = side.filters ?? filters();
    }
    const { likeForLike } = measured(workspace(t, files), 'compare', 'now', 'before');
    assert.equal(likeForLike.answer, answer, name);
    if (reason) assert.match(likeForLike.reasons.join(' '), reason, name);
    else assert.deepEqual(likeForLike.reasons, [], name);
  }
});

test('an export with Compare on is like for like only when its period names prove it', t => {
  const file = (period, key = 'Top queries', name = 'scanner') => `${key},Last ${period} Clicks,Previous ${period} Clicks,Last ${period} Impressions,Previous ${period} Impressions\n${name},1,2,100,200\n`;
  const cwd = workspace(t, {
    'weeks/Queries.csv': file('7 days'), 'weeks/Chart.csv': file('7 days', 'Date', '2026-11-02') + '2026-11-03,1,2,100,200\n', 'days.csv': file('30 days'), 'months.csv': file('3 months'),
  });
  const weeks = measured(cwd, 'compare', 'weeks');
  assert.equal(weeks.likeForLike.answer, 'yes');
  assert.deepEqual(weeks.periods.previous, { label: 'Previous 7 days', from: null, to: null, days: 7, filters: null });
  assert.equal(measured(cwd, 'compare', 'days.csv').likeForLike.answer, 'unverified');
  const { likeForLike } = measured(cwd, 'compare', 'months.csv');
  assert.equal(likeForLike.answer, 'unverified');
  assert.match(likeForLike.reasons[0], /Last 3 months/);
});

test('periods of different length still get averages per day', t => {
  const cwd = workspace(t, { 'now/Chart.csv': chart('2026-10-01', 31), 'before/Chart.csv': chart('2026-09-03', 28) });
  const { totals } = measured(cwd, 'compare', 'now', 'before');
  assert.deepEqual([totals.clicks, totals.clicksBefore, totals.clicksPerDay, totals.clicksPerDayBefore], [310, 280, 10, 10]);
  const months = workspace(t, { 'now/Chart.csv': chart('2026-11-01', 1), 'before/Chart.csv': chart('2026-10-01', 1) });
  const month = measured(months, 'compare', 'now', 'before').totals;
  assert.deepEqual([month.clicks, month.clicksPerDay, month.clicksPerDayBefore], [10, null, null]);
});

test('compare stops when the two exports are in the wrong order or cannot be paired', t => {
  const comparison = (first, second) => `Top queries,${first} Clicks,${second} Clicks,${first} Impressions,${second} Impressions\nscanner,1,2,100,200\n`;
  const cwd = workspace(t, { 'dates.csv': comparison('Nov 2026', 'Oct 2026'), 'years.csv': comparison('This year', 'Last year') });
  refused(cwd, ['compare', fixture('previous'), fixture('current')], /current export first/i);
  refused(cwd, ['compare', fixture('current')], /two exports/i);
  refused(cwd, ['compare', fixture('comparison'), fixture('previous')], /two periods/i);
  refused(cwd, ['compare', 'dates.csv'], /Nov 2026.*Oct 2026/);
  refused(cwd, ['compare', 'years.csv'], /This year.*Last year/);
});

test('site totals stay unmeasured without a chart or device file', () => {
  const output = measured(plugin, 'compare', fixture('current/Queries.csv'), fixture('previous/Queries.csv'));
  assert.equal(output.state, 'partial');
  assert.equal(output.totals.state, 'unmeasured');
  assert.equal('clicks' in output.totals, false);
  assert.equal(output.queries.rowsInBoth.clickChange, -94);
  assert.equal(output.queries.clicksInRowsPercent, null);
  assert.equal(output.pages.state, 'unmeasured');
  assert.match(output.pages.reason, /page/);
});

test('compare finds nothing to measure when no row is in both periods', t => {
  const cwd = workspace(t, { 'now.csv': queryHeader + 'scanner,1,100,1%,4\n', 'before.csv': queryHeader + 'printer,1,100,1%,4\n' });
  const result = cli(cwd, 'compare', 'now.csv', 'before.csv');
  assert.equal(result.status, 2);
  assert.equal(result.output.state, 'unmeasured');
  assert.equal(result.output.queries.state, 'unmeasured');
});

test('position and CTR stay together when too few rows have clicks to separate them', t => {
  const cwd = workspace(t, {
    'now.csv': pageHeader + `${site}/a,20,800,2.5%,8\n${site}/b,30,1000,3%,5\n`,
    'before.csv': pageHeader + `${site}/a,60,1000,6%,4\n${site}/b,30,1000,3%,5\n`,
  });
  const { pages } = measured(cwd, 'compare', 'now.csv', 'before.csv');
  assert.equal(pages.positionEffect.state, 'unmeasured');
  for (const row of [pages.rowsInBoth, pages.drops.rows[0]]) {
    assert.deepEqual([row.fromImpressions, row.fromPositionOrCtr], [-12, -28]);
    assert.equal('fromPosition' in row || 'fromCtr' in row, false);
  }
});

test('position and CTR stay together when CTR does not fall with position or a position is missing', t => {
  const rows = (ctr, last) => pageHeader + Array.from({ length: 12 }, (_, index) => `${site}/${index},${Math.round(1000 * ctr(index + 1))},1000,,${index + 1}\n`).join('') + last;
  const cwd = workspace(t, {
    'rising-now.csv': rows(position => position / 100, `${site}/x,20,800,,8\n`),
    'rising-before.csv': rows(position => position / 100, `${site}/x,60,1000,,4\n`),
    'falling-now.csv': rows(position => 0.24 / position, `${site}/x,20,800,,0\n`),
    'falling-before.csv': rows(position => 0.24 / position, `${site}/x,60,1000,,4\n`),
  });
  const rising = measured(cwd, 'compare', 'rising-now.csv', 'rising-before.csv').pages;
  assert.equal(rising.positionEffect.state, 'unmeasured');
  assert.match(rising.positionEffect.reason, /does not fall/);
  const falling = measured(cwd, 'compare', 'falling-now.csv', 'falling-before.csv').pages;
  assert.equal(falling.positionEffect.state, 'observed');
  assert.equal(falling.drops.rows[0].position, null);
  for (const { drops } of [rising, falling]) assert.deepEqual([drops.rows[0].fromImpressions, drops.rows[0].fromPositionOrCtr], [-12, -28]);
});

test('a small difference in clicks is marked as possible chance', t => {
  const cwd = workspace(t, {
    'now.csv': queryHeader + 'real drop,30,1000,3%,5\nnoise,33,1000,3.3%,5\n',
    'before.csv': queryHeader + 'real drop,50,1000,5%,5\nnoise,50,1000,5%,5\n',
  });
  assert.deepEqual(measured(cwd, 'compare', 'now.csv', 'before.csv').queries.drops.rows.map(row => [row.query, row.mayBeChance]), [['real drop', false], ['noise', true]]);
});

test('the parts of a click change always add up and stay in proportion to the clicks of the page', () => {
  const row = (clicks, impressions, position) => ({ clicks, impressions, position });
  assert.deepEqual(splitChange(row(60, 1000, 4), row(20, 800, 8), -1), { fromImpressions: -12, fromPosition: -24, fromCtr: -4 });
  assert.deepEqual(splitChange(row(20, 800, 8), row(60, 1000, 4), -1), { fromImpressions: 12, fromPosition: 24, fromCtr: 4 });
  assert.deepEqual(splitChange(row(50, 1000, 3), row(45, 20000, 30), -1), { fromImpressions: 42.75, fromPosition: -20.25, fromCtr: -27.5 });
  assert.deepEqual(splitChange(row(0, 100, 5), row(4, 100, 5), -1), { fromImpressions: 0, fromPosition: 0, fromCtr: 4 });
});

test('compare also pairs rows that hold both query and page', t => {
  const rows = text => 'query,page,clicks,impressions,ctr,position\n' + text;
  const cwd = workspace(t, {
    'now.csv': rows(`scanner,${site}/a,5,100,0.05,4\nscanner,${site}/b,2,100,0.02,6\n`),
    'before.csv': rows(`scanner,${site}/a,9,100,0.09,4\nscanner,${site}/b,1,100,0.01,6\n`),
  });
  const { queryPages } = measured(cwd, 'compare', 'now.csv', 'before.csv');
  assert.deepEqual(queryPages.drops.rows.map(row => [row.query, row.page, row.clickChange]), [['scanner', site + '/a', -4]]);
  assert.equal(queryPages.rowsInBoth.rows, 2);
});

test('clicks on links to a section count for the page, but their impressions do not', t => {
  const cwd = workspace(t, {
    'pairs.csv': 'query,page,clicks,impressions,ctr,position\n'
      + `guide,${site}/a#one,5,1000,,2\nguide,${site}/a,100,1000,,2\nguide,${site}/a#two,0,900,,2\nguide,${site}/b,20,250,,8\n`
      + `label,${site}/a,1,100,,5\nlabel,${site}/a#two,3,300,,4\nlabel,${site}/b,2,100,,9\n`,
    'now.csv': pageHeader + `${site}/a,60,1000,6%,4\n`,
    'before.csv': pageHeader + `${site}/a,40,1000,4%,4\n${site}/a#one,20,900,2.22%,4\n`,
  });
  assert.deepEqual(measured(cwd, 'landing-pages', 'pairs.csv').queries.rows, [
    {
      query: 'guide', clicks: 125, impressionsOnOtherPages: 250,
      pages: [
        { page: site + '/a', clicks: 105, impressions: 1000, ctrPercent: 10.5, position: 2, impressionSharePercent: 80 },
        { page: site + '/b', clicks: 20, impressions: 250, ctrPercent: 8, position: 8, impressionSharePercent: 20 },
      ],
    },
    {
      query: 'label', clicks: 6, impressionsOnOtherPages: 100,
      pages: [
        { page: site + '/a', clicks: 4, impressions: 300, ctrPercent: 1.33, position: 4, impressionSharePercent: 75 },
        { page: site + '/b', clicks: 2, impressions: 100, ctrPercent: 2, position: 9, impressionSharePercent: 25 },
      ],
    },
  ]);
  const { rowsInBoth, onlyInPrevious } = measured(cwd, 'compare', 'now.csv', 'before.csv').pages;
  assert.deepEqual([rowsInBoth.clicksBefore, rowsInBoth.impressionsBefore, rowsInBoth.clickChange, onlyInPrevious.total], [60, 1000, 0, 0]);
});

test('low-ctr compares each page with the middle CTR of pages at a similar position', () => {
  const output = measured(plugin, 'low-ctr', fixture('current'));
  assert.equal(output.state, 'observed');
  assert.deepEqual([output.pagesChecked, output.pagesWithTooFewPeers, output.pagesUnder100Impressions], [4, 9, 0]);
  assert.deepEqual(output.pages, {
    total: 1,
    shown: 1,
    rows: [{ page: site + '/compare/label-printers', clicks: 20, impressions: 1000, ctrPercent: 2, position: 4, typicalCtrPercent: 6, missingClicks: 40 }],
  });
});

test('low-ctr leaves small pages out and does not judge links to a section on their own', t => {
  const rows = (count, name, values) => Array.from({ length: count }, (_, index) => `${site}/${name}${index},${values}\n`).join('');
  const cwd = workspace(t, {
    'Pages.csv': pageHeader + rows(4, 'normal-', '50,1000,5%,5') + `${site}/smallest,5,100,5%,5\n` + `${site}/weak,20,1000,2%,5\n`
      + `${site}/sections,10,1000,1%,5\n${site}/sections#one,40,1000,4%,5\n` + rows(8, 'small-', '0,99,0%,5') + rows(8, 'normal-0#part-', '0,1000,0%,5'),
  });
  const output = measured(cwd, 'low-ctr', 'Pages.csv');
  assert.deepEqual([output.pagesChecked, output.pagesUnder100Impressions], [7, 8]);
  assert.deepEqual(output.pages.rows.map(row => [row.page, row.typicalCtrPercent, row.missingClicks]), [[site + '/weak', 5, 30]]);
});

test('low-ctr lists a page only when a normal CTR would bring at least 10 clicks', t => {
  const normal = [1, 2, 3, 4, 5].map(name => `${site}/${name},50,1000,5%,5\n`).join('');
  const cwd = workspace(t, { 'Pages.csv': pageHeader + normal + `${site}/enough,0,200,0%,5\n${site}/too-few,0,199,0%,5\n${site}/half,50,2000,2.5%,5\n` });
  assert.deepEqual(measured(cwd, 'low-ctr', 'Pages.csv').pages.rows.map(row => [row.page, row.missingClicks]), [[site + '/enough', 10]]);
});

test('low-ctr stays unmeasured without pages to compare', t => {
  const cwd = workspace(t, { 'Pages.csv': pageHeader + [1, 2, 3, 4, 5].map(name => `${site}/${name},${name},1000,,3\n`).join('') });
  for (const [input, reason] of [[fixture('current/Queries.csv'), /no page rows/i], ['Pages.csv', /similar position/i]]) {
    const result = cli(cwd, 'low-ctr', input);
    assert.equal(result.status, 2);
    assert.equal(result.output.state, 'unmeasured');
    assert.match(result.output.reason, reason);
  }
});

test('landing-pages lists the queries that send searchers to several pages', () => {
  const output = measured(plugin, 'landing-pages', fixture('query-pages.csv'));
  assert.equal(output.state, 'observed');
  assert.deepEqual(Object.entries(output).filter(([, value]) => typeof value === 'number'), [['queriesChecked', 5]]);
  assert.deepEqual(output.queries, {
    total: 2,
    shown: 2,
    rows: [
      {
        query: 'barcode labels', clicks: 50, impressionsOnOtherPages: 600,
        pages: [
          { page: site + '/tools/labels', clicks: 40, impressions: 1000, ctrPercent: 4, position: 5, impressionSharePercent: 62.5 },
          { page: site + '/blog/label-sizes', clicks: 10, impressions: 600, ctrPercent: 1.67, position: 9, impressionSharePercent: 37.5 },
        ],
      },
      {
        query: 'handheld scanner', clicks: 17, impressionsOnOtherPages: 500,
        pages: [
          { page: site + '/tools/handheld-scanners', clicks: 8, impressions: 500, ctrPercent: 1.6, position: 6.5, impressionSharePercent: 50 },
          { page: site + '/tools/scanners', clicks: 9, impressions: 400, ctrPercent: 2.25, position: 7.5, impressionSharePercent: 40 },
          { page: site + '/blog/trade-show-recap', clicks: 0, impressions: 100, ctrPercent: 0, position: 14, impressionSharePercent: 10 },
        ],
      },
    ],
  });
});

test('landing-pages counts a page that gets few impressions but a real share of the clicks', t => {
  const cwd = workspace(t, {
    'api.csv': `query,page,clicks,impressions,ctr,position\nscanner,${site}/a,10,950,0.01,4\nscanner,${site}/b,5,50,0.1,2\nprinter,${site}/a,0,950,0,4\nprinter,${site}/b,0,50,0,2\n`,
  });
  const { queries } = measured(cwd, 'landing-pages', 'api.csv');
  assert.deepEqual(queries.rows.map(row => [row.query, row.pages.length]), [['scanner', 2]]);
});

test('landing-pages stays unmeasured without usable rows that hold both query and page', t => {
  const cwd = workspace(t, { 'api.csv': `query,page,clicks,impressions,ctr,position\nscanner,${site}/a,,,,\nscanner,${site}/b,0,0,0,0\n` });
  for (const [input, reason] of [[fixture('current'), /does not pair/], ['api.csv', /no impressions/]]) {
    const result = cli(cwd, 'landing-pages', input);
    assert.equal(result.status, 2);
    assert.equal(result.output.state, 'unmeasured');
    assert.match(result.output.reason, reason);
  }
});

test('results for one period say which dates and filters they cover', () => {
  const period = { from: '2026-11-02', to: '2026-11-29', days: 28, filters: ['Search type: Web (text-based)', 'Date: Nov 2, 2026-Nov 29, 2026'] };
  for (const action of ['positions', 'low-ctr']) assert.deepEqual(measured(plugin, action, fixture('current')).period, period);
  assert.deepEqual(measured(plugin, 'landing-pages', fixture('query-pages.csv')).period, { from: null, to: null, days: null, filters: null });
  assert.equal(measured(plugin, 'positions', fixture('comparison')).period.label, 'Last 28 days');
});

test('--client saves each result as a new file in the client folder', t => {
  const cwd = workspace(t, { '.seo/clients/northstar/config.json': '{}' });
  const saved = [1, 2].map(() => measured(cwd, 'positions', fixture('current'), '--client', 'northstar').savedTo);
  assert.equal(new Set(saved).size, 2);
  for (const file of saved) {
    assert.match(file, /^\.seo\/clients\/northstar\/search-console\/\d{4}-\d{2}-\d{2}T.*positions\.json$/);
    const record = JSON.parse(readFileSync(join(cwd, file), 'utf8'));
    assert.equal(record.queries.total, 7);
    assert.deepEqual(record.input, [fixture('current')]);
    assert.ok(Date.parse(record.calculatedAt));
  }
  assert.equal(readdirSync(join(cwd, '.seo/clients/northstar/search-console')).length, 2);
});

test('--client uses an older client folder when it is the only one', t => {
  const older = "Clients/Joe's Plumbing Co.";
  const cwd = workspace(t, { [older + '/keywords/seeds.json']: '{}' });
  const first = measured(cwd, 'positions', fixture('current'), '--client', 'joes-plumbing-co');
  assert.equal(dirname(first.savedTo), older + '/search-console');
  assert.equal('clientNote' in first, false);
  mkdirSync(join(cwd, 'Clients/Joes Plumbing Co/keywords'), { recursive: true });
  refused(cwd, ['positions', fixture('current'), '--client', 'joes-plumbing-co'], /more than one/i);
  mkdirSync(join(cwd, '.seo/clients/joes-plumbing-co'), { recursive: true });
  const second = measured(cwd, 'positions', fixture('current'), '--client', 'joes-plumbing-co');
  assert.equal(dirname(second.savedTo), '.seo/clients/joes-plumbing-co/search-console');
  assert.match(second.clientNote, /Joe's Plumbing Co\./);
  assert.equal(readdirSync(join(cwd, older, 'search-console')).length, 1);
});

test('--client never writes outside a known client folder', t => {
  const cwd = workspace(t, { '.seo/clients/other/config.json': '{}', 'Clients/northstar/holiday.txt': 'not SEO work', 'outside/config.json': '{}' });
  symlinkSync(join(cwd, 'outside'), join(cwd, '.seo/clients/linked'));
  for (const client of ['northstar', 'linked', '../outside', 'Other', '']) {
    refused(cwd, ['positions', fixture('current'), '--client', client], /client/i);
  }
  assert.deepEqual(readdirSync(join(cwd, '.seo/clients')).sort(), ['linked', 'other']);
  for (const folder of ['outside', 'Clients/northstar', '.seo/clients/other']) assert.equal(existsSync(join(cwd, folder, 'search-console')), false, folder);
});

test('a result without a measurement is not saved', t => {
  const cwd = workspace(t, { '.seo/clients/northstar/config.json': '{}' });
  const result = cli(cwd, 'landing-pages', fixture('current'), '--client', 'northstar');
  assert.equal(result.status, 2);
  assert.equal('savedTo' in result.output, false);
  assert.equal(existsSync(join(cwd, '.seo/clients/northstar/search-console')), false);
});

test('--limit sets the length of each list and rejects other values', () => {
  const { queries } = measured(plugin, 'positions', fixture('current'), '--limit', '2');
  assert.deepEqual([queries.total, queries.shown, queries.rows.length], [7, 2, 2]);
  for (const limit of ['0', '1.5', 'many', '-1']) refused(plugin, ['positions', fixture('current'), '--limit=' + limit], /limit/i);
  refused(plugin, ['positions', fixture('current'), '--unknown'], /unknown/i);
});

test('a comparison of two full exports stays short enough to read in a chat', t => {
  const rows = (name, change) => Array.from({ length: 1000 }, (_, index) => {
    const clicks = change ? 40 + index % 23 : 40 + index % 31;
    return `${name(index + (change ? 100 : 0))},${clicks},${3000 + index},1%,${1 + index % 40}\n`;
  }).join('');
  const query = index => `a longer search query with several words number ${index}`;
  const page = index => `${site}/category/subcategory/a-descriptive-page-address-with-many-words-${index}/`;
  const cwd = workspace(t, Object.fromEntries([['now', false], ['before', true]].flatMap(([folder, change]) => [
    [folder + '/Queries.csv', queryHeader + rows(query, change)],
    [folder + '/Pages.csv', pageHeader + rows(page, change)],
    [folder + '/Chart.csv', chart(change ? '2026-10-05' : '2026-11-02', 28)],
    [folder + '/Filters.csv', filters()],
  ])));
  const result = cli(cwd, 'compare', 'now', 'before');
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.output.pages.drops.total > 10 && result.output.pages.onlyInCurrent.total === 100);
  assert.ok(result.stdout.length < 30000, String(result.stdout.length));
});

test('the helper also runs when the plugin folder is a link', t => {
  const linked = join(workspace(t), 'plugin');
  symlinkSync(plugin, linked);
  const result = spawnSync(process.execPath, [join(linked, 'scripts', 'search-console.mjs'), 'help'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^search-console\.mjs </);
});

test('the documents name actions and fields that the helper has', () => {
  const read = file => readFileSync(join(plugin, file), 'utf8');
  const actions = cli(plugin, 'help').stdout.match(/<([a-z|-]+)>/)[1].split('|');
  const reference = 'references/search-console.md';
  const uses = {
    [reference]: actions,
    'skills/search-actions/SKILL.md': actions,
    'commands/cannibalization.md': ['landing-pages'],
    'commands/content-decay.md': ['compare'],
    'commands/report.md': ['compare'],
  };
  assert.match(read('references/provider-routing.md'), /\(search-console\.md\)/);
  for (const [file, named] of Object.entries(uses)) {
    if (file !== reference) assert.match(read(file), /references\/search-console\.md\)/, file);
    for (const action of named) {
      assert.ok(actions.includes(action), action);
      assert.ok(read(file).includes('`' + action + '`'), `${file}: ${action}`);
    }
  }
  const fields = [...read(reference).matchAll(/`([a-z]+[A-Z][A-Za-z]*)`/g)].map(([, field]) => field);
  assert.ok(fields.length > 0);
  for (const field of fields) assert.match(read('scripts/search-console.mjs'), new RegExp('\\b' + field + '\\b'), field);
});
