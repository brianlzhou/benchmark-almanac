import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claimsBenchRows, finSpreadRows } from './taktile.ts';

function flight(input: unknown) {
  const s = JSON.stringify(input);
  return [s.slice(0, 43), s.slice(43)].map(v =>
    `<script>self.__next_f.push(${JSON.stringify([1, v])})</script>`).join('');
}

const title = 'ClaimsBench: label and paid accuracy';
const note = 'Both markets is the mean of the German and US scores; Hard and Representative are means of the two markets too. Cost is per claim, the mean of the two markets.';
function claims() {
  const columns = [
    { key: 'all', label: 'Both markets' }, { key: 'de', label: 'Germany' }, { key: 'us', label: 'US' },
    { key: 'hard', label: 'Hard' }, { key: 'rep', label: 'Representative' },
    { key: 'cost', label: '$$ per claim', asc: true, log: true },
  ];
  const groups = { closed: 'Closed model', open: 'Open-weight model' };
  const rows = Array.from({ length: 21 }, (_, i) => {
    const score = 92 - Math.max(1, i);
    const vals = [score, score, score + 0.1, score - 3, score + 4, 0.0037];
    const cells = Object.fromEntries(columns.map(({ key }, j) =>
      [key, [vals[j], j === 5 ? '$$0.0037' : vals[j].toFixed(1) + '%'] as [number, string]]));
    return { method: `Model ${i} (Publisher)`, group: i ? 'closed' : 'open', mark: i ? 'icon' : 'text:DS', cells };
  });
  const body = rows.map((r, i) => {
    const cells = Object.values(r.cells).map(([, label]) => `<td>${label.replace('$$', '$')}</td>`).join('');
    return `<tr><td>${i < 2 ? 1 : i + 1} ${i ? '' : 'DS '}${r.method} ${i ? groups.closed : groups.open}</td>${cells}</tr>`;
  }).join('');
  const head = ['Model', 'Both markets ↓', 'Germany ↕', 'US ↕', 'Hard ↕', 'Representative ↕', '$ per claim ↕'];
  const visible = `<h1>ClaimsBench: Evaluating AI Agents for Insurance Claims</h1>
    Benchmark · November 2026 · 660 German cases · 600 US cases
    We tested 21 models against every case with expert instructions. within 2 cents of the answer key
    <section id="leaderboard">${title}<table><tr>${head.map(v => `<th>${v}</th>`).join('')}</tr>${body}</table>${note}</section>`;
  return { visible, chart: { title, note, columns, groups, highlight: [], rows: rows.reverse(), rowLabel: 'Model' } };
}

test('ClaimsBench uses published averages, independent difficulty parts, exact cost and source openness', () => {
  const { visible, chart } = claims();
  const rows = claimsBenchRows(visible + flight(chart));
  assert.equal(rows.length, 21);
  assert.deepEqual(rows[0], { model: 'Model 0', setting: 'Expert instructions', score: 91, cost: 0.0037,
    open: true, metrics: { germany: 91, us: 91.1, hard: 88, representative: 95 } });
  assert.equal(rows[1].score, 91);
  assert.equal(rows[1].open, false);
});

test('ClaimsBench rejects truncated, duplicated, relabeled and inconsistent charts', () => {
  const { visible, chart } = claims();
  const source = visible + flight(chart);
  for (const bad of [source.replace('660', '66'), source.replace('Germany ↕', 'US ↕'),
    source.replace('$0.0037', '$0.0038'), source.replace('91.0%', '92.0%'), source + flight(chart),
    source.replace('Open-weight model', 'Closed model'), source.replace('2 cents', '2 dollars'),
    visible + flight({ ...chart, rows: chart.rows.slice(1) }),
    visible + flight({ ...chart, rows: chart.rows.map((r, i) => i ? r : chart.rows[1]) })]) {
    assert.throws(() => claimsBenchRows(bad));
  }
  chart.rows[0].cells.all = [0, '0.0%'];
  assert.throws(() => claimsBenchRows(visible + flight(chart)));
});

function spread() {
  const reason = ['GPT-5.2', 'GPT-5', 'Claude Opus 4.6', 'Claude Sonnet 4.5', 'Claude Haiku 4.5', 'Gemini 3.1 Pro', 'Gemini 2.5 Pro'];
  const extract = ['Gemini 3.1 Pro', 'Gemini 3 Flash', 'Gemini 2.5 Pro', 'Gemini 2.5 Flash'];
  const tools = ['All tools', 'No calculator tool'];
  const configs = [...reason.map(model => [model, extract[0], tools[0]]),
    ...extract.slice(1).map(model => [reason[0], model, tools[0]]), [reason[0], extract[0], tools[1]]];
  const results = configs.map(([reasoningModel, docExtractionModel, tools], i) =>
    ({ id: i + 1, reasoningModel, docExtractionModel, tools, matchRate: (965 - i) / 1000 }));
  const human = { id: 0, reasoningModel: 'Human', docExtractionModel: '', tools: '', matchRate: 0.89 };
  const full = { results: [human, ...results], humanBaseline: 0.89 };
  const multi = results.slice().reverse().map((r, i) => ({ ...r, id: i + 1, matchRate: (975 - i) / 1000 }));
  const parts = {
    multiPeriod: { humanBaseline: 0.91, results: multi },
    ytd: { humanBaseline: 0.86, results: results.map((r, i) => ({ ...r, matchRate: (948 - i) / 1000 })) },
  };
  const view = (data: typeof results) => 'Chart Table Model configuration Field match rate ' +
    data.map(r => `${r.reasoningModel} ${r.docExtractionModel} for extraction · ${r.tools} ${(100 * r.matchRate).toFixed(1)} % `.repeat(2)).join('');
  const visible = `<h1>FinSpread-Bench</h1>Benchmark · March 2026
    1,312 fields across 84 documents. Overall field match rate is the primary metric.
    Reasoning model ${reason.join(' ')} Doc extraction model ${extract.join(' ')} Tooling ${tools.join(' ')}
    one dimension at a time ${view(results)} Multi-period spreading Year-to-date spreading ${view(multi)}`;
  return { visible, full, parts };
}

test('FinSpread-Bench joins the tabs by both models and tools, independent of rank', () => {
  const { visible, full, parts } = spread();
  const rows = finSpreadRows(visible + flight(full) + flight(parts));
  assert.equal(rows.length, 11);
  assert.deepEqual(rows[0], { model: 'GPT-5.2', models: ['GPT-5.2', 'Gemini 3.1 Pro'],
    setting: 'Gemini 3.1 Pro for extraction · All tools', score: 96.5,
    metrics: { multiPeriod: 96.5, yearToDate: 94.8 } });
  assert.equal(rows[5].models, undefined);
  assert.equal(rows[10].setting, 'Gemini 3.1 Pro for extraction · No calculator tool');
  assert.deepEqual(rows[10].metrics, { multiPeriod: 97.5, yearToDate: 93.8 });
  assert(!rows.some(r => r.model === 'Human'));
});

test('FinSpread-Bench rejects missing settings, changed references and invalid or duplicate period results', () => {
  const { visible, full, parts } = spread();
  const head = visible + flight(full);
  const source = head + flight(parts);
  for (const bad of [source.replace('84 documents', '83 documents'), source.replace('96.5 %', '96.6 %'),
    source + flight(parts), source.replace('March 2026', 'April 2026'),
    head + flight({ ...parts, ytd: { ...parts.ytd, results: parts.ytd.results.slice(1) } }),
    visible + flight({ ...full, humanBaseline: 0.99 }) + flight(parts)]) {
    assert.throws(() => finSpreadRows(bad));
  }
  for (const mutation of [{ tools: '' }, { matchRate: 10 }, { matchRate: '0.97' },
    { docExtractionModel: 'Gemini 3 Flash' }, { id: 4 }, { reasoningModel: 'Human' }]) {
    const changed = structuredClone(parts);
    Object.assign(changed.ytd.results[1], mutation);
    assert.throws(() => finSpreadRows(head + flight(changed)));
  }
});
