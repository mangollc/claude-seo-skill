import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const script = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'generate_power_report.py');
const ready = spawnSync('python3', ['-c', 'import reportlab, PIL']).status === 0;
const options = { skip: ready ? false : 'Needs Python 3 with reportlab and Pillow.' };

// RL_pageCompression=0 makes reportlab write the text of each page into the PDF as plain text.
function report(t, ...tables) {
  const cwd = mkdtempSync(join(tmpdir(), 'power-report-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const data = { client: { name: 'Northstar' }, composite_score: 70, sections: [], extra_pages: tables };
  writeFileSync(join(cwd, 'data.json'), JSON.stringify(data));
  const args = ['-B', script, '--data', 'data.json', '--out-pdf', 'report.pdf', '--out-html', 'report.html'];
  const result = spawnSync('python3', args, { cwd, encoding: 'utf8', env: { ...process.env, RL_pageCompression: '0' } });
  assert.equal(result.status, 0, result.stderr);
  const drawn = readFileSync(join(cwd, 'report.pdf'), 'latin1').split('endstream')
    .map(page => [...page.matchAll(/ ([\d.-]+) Tm \((.*?)\) Tj/g)].map(([, height, text]) => ({ height: Number(height), text })))
    .filter(texts => texts.length);
  // Every page after the cover has a line at height 40, with the footer text at 28 below it.
  const low = drawn.slice(1).flat().filter(({ height }) => height < 44 && height !== 28);
  assert.deepEqual(low, [], 'No text runs into the footer.');
  return { pages: drawn.map(texts => texts.map(({ text }) => text)), html: readFileSync(join(cwd, 'report.html'), 'utf8') };
}

test('a long table continues on the next PDF pages', options, t => {
  const keywords = Array.from({ length: 60 }, (_, index) => `keyword ${index + 1}`);
  const { pages } = report(t,
    { type: 'table', title: 'Gaps', columns: ['Keyword', 'Volume'], rows: keywords.map(keyword => [keyword, '10']), note: 'Made-up data' },
    { type: 'table', title: 'Next table', columns: ['Page'], rows: [['pricing']] });
  const found = pages.filter(texts => texts.includes('Gaps'));
  assert.deepEqual(found.flat().filter(text => text.startsWith('keyword ')), keywords);
  for (const texts of found) {
    assert.ok(texts.includes('KEYWORD') && texts.includes('VOLUME'), 'Each page names the columns.');
    assert.ok(texts.some(text => text.startsWith('keyword ')), 'Each page has rows.');
  }
  assert.equal(pages.flat().filter(text => text === 'Made-up data').length, 1);
  assert.deepEqual(pages.flat().filter(text => /^Page \d+$/.test(text)), pages.slice(1).map((_, index) => `Page ${index + 2}`));
});

test('a long table cell keeps all of its text in the PDF', options, t => {
  const words = Array.from({ length: 60 }, (_, index) => `word${index + 1}`);
  const { pages } = report(t, { type: 'table', title: 'Fixes', columns: ['Page', 'Fix'], rows: [['pricing', words.join(' ')]] });
  assert.deepEqual(pages.flat().join(' ').match(/word\d+/g), words);
});

test('a row status that the report does not know still gives an HTML report', options, t => {
  const { html } = report(t, {
    type: 'table', title: 'Checks', columns: ['Check', 'Result'], status_col: 1, rows: [{ cells: ['Sitemap', 'Not measured'], status: 'unknown' }],
  });
  assert.match(html, /Not measured/);
});

test('a long address stays inside its table column', options, t => {
  const address = 'https://www.northstar.example/services/emergency-plumbing-in-brooklyn-heights/night-and-weekend-visits/';
  const { pages } = report(t, { type: 'table', title: 'Pages', columns: ['Address', 'Clicks'], rows: [[address, '12']] });
  const lines = pages.flat().filter(text => text.length > 3 && address.includes(text));
  assert.equal(lines.join(''), address);
  const measure = 'import sys; from reportlab.pdfbase.pdfmetrics import stringWidth; print(max(stringWidth(line, "Helvetica-Bold", 8.5) for line in sys.argv[1:]))';
  const widest = Number(spawnSync('python3', ['-c', measure, ...lines], { encoding: 'utf8' }).stdout);
  // The table is 504 points wide, so each of the two columns has 252, less 6 on each side.
  assert.ok(widest > 0 && widest <= 240, `The widest line has ${widest} points.`);
});

test('a long roadmap continues on the next PDF pages', options, t => {
  // The second phase has 6 to 20 items, so the third one starts at many different heights.
  const plans = Array.from({ length: 15 }, (_, index) => ({
    type: 'roadmap',
    title: `Plan ${index + 6}`,
    phases: [15, index + 6, 15].map((count, phase) => ({
      name: `Phase ${phase + 1}`, goal: 'One goal', items: Array.from({ length: count }, (_, item) => `item ${phase + 1}-${item + 1}`),
    })),
  }));
  const { pages } = report(t, ...plans);
  for (const { title, phases } of plans) {
    const found = pages.filter(texts => texts.includes(title));
    assert.deepEqual(found.flat().filter(text => text.startsWith('item ')), phases.flatMap(phase => phase.items), title);
    for (const texts of found) {
      const steps = texts.filter(text => /^(?:Phase|item) /.test(text)).map(text => text.replace(/-\d+$/, ''));
      const groups = steps.filter((step, index) => step !== steps[index - 1]).join();
      assert.match(groups, /^(?:Phase (\d),item \1(?:,|$))+$/, `${title}: each phase name has its items below it, on every page.`);
    }
  }
  assert.deepEqual(pages.flat().filter(text => /^Page \d+$/.test(text)), pages.slice(1).map((_, index) => `Page ${index + 2}`));
});

test('the note under a full roadmap stays above the footer', options, t => {
  // Plans of 30 to 44 items end at every height near the bottom of a page. The report function checks the footer.
  const plans = Array.from({ length: 15 }, (_, index) => ({
    type: 'roadmap',
    title: 'Plan',
    note: 'This made-up note is long enough for a second line. '.repeat(3),
    phases: [{ name: 'Phase 1', items: Array.from({ length: index + 30 }, () => 'One item') }],
  }));
  const { pages } = report(t, ...plans);
  assert.equal(pages.flat().filter(text => text.startsWith('This made-up note')).length, 15);
});
