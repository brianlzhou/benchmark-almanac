import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkKaggle, proRows, proStats, reviewedProRows, standardRows } from './extractbench-csv.ts';
import history from './extractbench-pro-history.json' with { type: 'json' };

import pro from '../../leaderboards/extractbench-pro.ts';
import { parseCsv as parse } from '../util.ts';
type RecordRow = Record<string, string>;
function table(rs: RecordRow[]) {
  const keys = Object.keys(rs[0]);
  return [keys.join(','), ...rs.map(r => keys.map(k => r[k]).join(','))].join('\n');
}

const sizes = ['Short', 'Medium', 'Long'];
const costs = { Cost_Per_Page: '0.0023', Grounding_Added_Cost_Per_Page: '0', Confidence_Added_Cost_Per_Page: '' };
function system(n: number) {
  return { Provider: 'System ' + n, Category: 'Coding Agents', Pipeline: 'run_' + n, Reasoning: '', include_in_rankings: 'true' };
}
const scopes: Record<string, number[]> = {
  all: [100, 81], interpretation_rules: [22, 22], custom_terminology: [14, 14],
  conditional_aggregation: [12, 9], relational_diagrams: [20, 19], charts_and_maps: [25, 10], long_single_pages: [7, 7],
};
function proFixture(): RecordRow[] {
  return Array.from({ length: 21 }, (_, i) => Object.entries(scopes).map(([key, [n, g]]) => {
    const row: RecordRow = { ...system(i), Challenge: key, Documents: String(n), Grounding_Documents: String(g), ...costs, Latency_S_Per_Doc: '' };
    for (const suffix of ['@30m', '@3h']) {
      for (const name of ['Value_F1', 'Value_Precision', 'Value_Recall', 'Word_Grounding', 'Page_Grounding']) row[name + suffix] = '51.20';
      row['Perfect_Documents' + suffix] = suffix === '@30m' ? '0' : '100';
      row['Confidence_Coverage' + suffix] = '95.74';
      row['Confidence_AUGRC' + suffix] = '0.002345678901';
    }
    return row;
  })).flat();
}
function standardFixture(): RecordRow[] {
  return Array.from({ length: 66 }, (_, i) => {
    const row: RecordRow = { ...system(i), ...costs, Overall: '65.22', Word_Grounding: '48', Page_Grounding: '53',
      Confidence_AUGRC: '', Confidence_Coverage: '0', include_in_rankings: i === 65 ? 'false' : 'true' };
    for (const size of sizes) {
      row[size] = '0';
      for (const name of ['Cost', 'P', 'R', 'Word_Grounding', 'Page_Grounding', 'Latency_S_Per_Doc', 'Confidence_AUGRC']) row[name + '_' + size] = '0';
    }
    return row;
  });
}

test('Pro keeps exact systems, effort and cost, with one official score and two independent windows', () => {
  const data = proFixture();
  for (const r of data.slice(0, 14)) {
    r.Provider = 'Codex Example ' + (r.Pipeline === 'run_0' ? 'Low' : 'Medium');
    r.Reasoning = r.Pipeline === 'run_0' ? 'low' : 'medium';
    r.Pipeline = 'shared';
    if (r.Reasoning === 'medium') r['Perfect_Documents@30m'] = '100';
  }
  const rows = proRows('\uFEFF' + table(data.reverse()).replaceAll('\n', '\r\n'), parse);
  assert.equal(rows.length, 21);
  const a = rows.find(r => r.setting === 'low')!;
  assert.equal(a.model, 'Example');
  assert.equal(a.score, 0);
  assert.equal(a.harness, 'shared');
  assert.equal(a.cost, undefined);
  assert.equal(a.metrics?.interpretation_rules, 0);
  assert.equal(a.metrics?.interpretation_rules_3h, 100);
  assert.equal(a.metrics?.Perfect_Documents_3h, 100);
  assert.equal(a.metrics?.Perfect_Documents_No_Time_Limit, undefined);
  assert.equal(a.metrics?.Confidence_AUGRC_3h, 0.002345678901);
  assert.equal(a.metrics?.Latency_S_Per_Doc, undefined);
  assert.equal(a.metrics?.Grounding_Added_Cost_Per_Page, 0);
  assert.equal(a.metrics?.Cost_Per_Page, 0.0023);
  assert.equal(rows.find(r => r.setting === 'medium')?.metrics?.interpretation_rules, 100);
  assert.equal(proStats.Perfect_Documents_3h.unit, '%');
  assert.equal(proStats.Latency_S_Per_Doc.unit, 'seconds');
  assert.equal(proStats.Confidence_AUGRC.better, 'lower');
  assert.equal(proStats.Value_Precision.unit, '%');
});

test('Pro rejects malformed, mixed and incomplete groups and changed units or totals', () => {
  const mutate: Array<(rs: RecordRow[]) => void> = [
    a => { a.pop(); }, a => { a.shift(); }, a => { a.push(a[0]); }, a => { a.push(a[2]); },
    a => { a[1].Challenge = 'other'; }, a => { a[0].Challenge = 'overall'; },
    a => { a[1].Pipeline = 'wrong'; }, a => { a[2].Reasoning = 'other'; }, a => { a[3].Category = 'new'; },
    a => { a[0].Provider = ' '; }, a => { a[2].include_in_rankings = 'false'; },
    a => { a[0].include_in_rankings = 'TRUE'; }, a => { a[0].Documents = '99'; },
    a => { a[1].Grounding_Documents = '20'; }, a => { a[1]['Value_F1@30m'] = ''; },
    a => { a[1]['Perfect_Documents@30m'] = '40'; }, a => { a[1]['Perfect_Documents@3h'] = '0'; },
    a => { a[0]['Perfect_Documents@30m'] = '10'; }, a => { a[1]['Word_Grounding@3h'] = '46%'; },
    a => { a[0]['Confidence_Coverage@3h'] = ''; }, a => { a[2]['Confidence_AUGRC@3h'] = '7'; },
    a => { a[0].Grounding_Added_Cost_Per_Page = ''; }, a => { a[1].Grounding_Added_Cost_Per_Page = ''; },
    a => { a[0].Cost_Per_Page = ''; }, a => { a[5].Cost_Per_Page = ''; },
    a => { a[0].Cost_Per_Page = '-1'; }, a => { a[0].Latency_S_Per_Doc = 'NaN'; },
    a => { a[0]['Value_Recall@3h'] = '101'; }, a => { a.splice(0, 7); },
  ];
  for (const change of mutate) {
    const a = proFixture();
    change(a);
    assert.throws(() => proRows(table(a), parse), /ExtractBench/, String(change));
  }
  const csv = table(proFixture());
  for (const damaged of [
    csv.replace('Perfect_Documents@3h', 'Perfect_Documents_No_Time_Limit'),
    csv.replace('Perfect_Documents@30m', 'Perfect_Documents'),
    csv.replace('Value_F1@30m', 'Value_F1@3h'), csv + ',extra', csv.replace('System 0', '"System 0'),
    csv.replace('Value_F1@30m', 'Value_F1@60m'), '', '<html>redirect</html>',
  ]) assert.throws(() => proRows(damaged, parse), /ExtractBench/);
});

test('Pro excludes whole unranked groups and detects reversed windows even when both totals add up', () => {
  const rs = proFixture();
  for (const r of rs.slice(0, 7)) {
    rs.push({ ...r, Provider: 'Nonranked', include_in_rankings: 'false' });
  }
  for (const r of rs.slice(7, 14)) r.Provider = 'Example High';
  const parsed = proRows(table(rs), parse);
  assert.equal(parsed.length, 21);
  assert.equal(parsed[1].model, 'Example High');
  for (const r of rs.slice(0, 7)) {
    r['Perfect_Documents@3h'] = '0';
    r['Perfect_Documents@30m'] = '100';
  }
  assert.throws(() => proRows(table(rs), parse), /reversed/);
});

test('Standard retains zero scores and metrics, agent names, blank cells and explicit exclusions', () => {
  const data = standardFixture();
  Object.assign(data[0], { Provider: 'Claude Code (Example)', Overall: '0', Reasoning: 'high' });
  const rows = standardRows(table(data), parse);
  assert.equal(rows.length, 65);
  assert.equal(rows[0].model, 'Claude Example');
  assert.equal(rows[0].setting, 'high');
  assert.equal(rows[0].harness, 'Claude Code');
  assert.equal(rows[0].score, 0);
  assert.equal(rows[0].metrics?.Confidence_Coverage, 0);
  assert.equal(rows[0].metrics?.Confidence_AUGRC, undefined);
  assert.equal(rows[0].metrics?.Short, 0);
  assert.equal(rows[0].cost, undefined);
  assert.equal(rows[0].metrics?.Cost_Per_Page, 0.0023);
  assert(!rows.some(r => r.model === 'System 65'));
  for (const [key, value] of [['include_in_rankings', '1'], ['Overall', ''], ['Overall', '1/3'], ['Long', '101'], ['P_Short', 'Infinity'], ['Cost_Per_Page', '-1']]) {
    assert.throws(() => standardRows(table([{ ...data[0], [key]: value }, ...data.slice(1)]), parse), /ExtractBench/);
  }
  assert.throws(() => standardRows(table(data.slice(1)), parse), /at least 65/);
  assert.throws(() => standardRows(table([...data, data[1]]), parse), /duplicate/);
  assert.throws(() => standardRows(table(data).replace('Overall', 'Overall@3h'), parse), /changed columns/);
  assert.throws(() => standardRows(table(data).replace('Short', 'New_Measure'), parse), /changed columns/);
});

test('The two ExtractBench sources have separate coverage guards', () => {
  const rows = Array.from({ length: 25 }, (_, i) => ({ source: 'kaggle', model: 'K' + i, score: i }));
  const official = standardRows(table(standardFixture()), parse);
  Object.assign(official[1], { model: 'PageIndex Page Extract 2', harness: 'pageindex_page_extract_2' });
  Object.assign(rows[0], { model: 'GPT-6.3 Astra', date: '2026-12-12' });
  const both = [...official, ...rows];
  assert.equal(checkKaggle(both).length, 90);
  const older = both.map(r => r === rows[0] ? { ...r, date: '2026-12-11' } : r);
  assert.throws(() => checkKaggle(older), /missing December/);
  const replaced = both.map(r => r === official[1] ? { ...r, model: 'Another system' } : r);
  assert.throws(() => checkKaggle(replaced), /stale official/);
  const larger = [...both, { model: 'Earlier PageIndex', harness: 'pageindex_extract_max', score: 1 }];
  assert.throws(() => checkKaggle(larger), /stale official/);
  assert.throws(() => checkKaggle(rows), /incomplete official/);
  assert.throws(() => checkKaggle(both.slice(0, -1)), /incomplete Kaggle/);
  assert.throws(() => checkKaggle([...both, rows[1]]), /duplicate Kaggle/);
  assert.throws(() => checkKaggle([...both, { source: 'kaggle', model: 'Extra', score: NaN }]), /incomplete Kaggle/);
});

test('Retained measurements remain separate, with no silent replacement of reviewed Pro systems', async t => {
  assert.equal(history.rows.length, 19);
  assert.equal(history.rows.flatMap(r => Object.keys(r.metrics)).filter(k => k.endsWith('_No_Time_Limit')).length, 76);
  assert.equal(history.rows.reduce((n, r) => n + Object.keys(r.metrics).length, 0), 332);
  assert.equal(history.rows.find(r => r.provider === 'Datalab Accurate')?.score, 42);
  const fixture = proFixture();
  for (const [i, r] of fixture.entries()) {
    const prior = history.rows[Math.floor(i / 7)];
    if (prior) Object.assign(r, { Provider: prior.provider, Pipeline: prior.harness, Reasoning: prior.setting ?? '' });
    else {
      const mode = i < 140 ? 'Balanced' : 'Fast';
      Object.assign(r, { Provider: 'Datalab ' + mode, Pipeline: 'datalab_extract_' + mode.toLowerCase() });
    }
    r.Confidence_Added_Cost_Per_Page = '0';
    r.Latency_S_Per_Doc = '3.125';
  }
  // The historical input remains reproducible, but it is no longer a valid live ranking.
  t.mock.method(globalThis, 'fetch', async () => new Response(table(fixture)));
  await assert.rejects(pro.fetch(), /withdrew Pi/);
  const unreviewed = fixture.map(r => r.Pipeline === 'pi_extract_hy4_vision_evidence'
    ? { ...r, Provider: 'PageIndex Page Extract 2 Pro', Pipeline: 'pageindex_page_extract_2_pro', Reasoning: '' }
    : r);
  assert.throws(() => reviewedProRows(table(unreviewed), parse), /missing reviewed Pro system Pi/);
  const current = reviewedProRows(table(fixture), parse);
  const missing = fixture.map(r => r.Provider === 'Datalab Fast' ? { ...r, Provider: 'Replacement' } : r);
  assert.throws(() => reviewedProRows(table(missing), parse), /missing new Pro system/);
  assert.equal(current.length, 21);
  assert(current.every(r => Object.keys(r.metrics!).every(k => !k.endsWith('_No_Time_Limit'))));
  const replaced = fixture.map((r, i) => i < 7 ? { ...r, Provider: 'Replacement' } : r);
  assert.throws(() => reviewedProRows(table(replaced), parse), /missing reviewed Pro/);
  assert.throws(() => reviewedProRows(table(fixture.map(r => ({ ...r, Latency_S_Per_Doc: '' }))), parse), /incomplete Pro Latency/);
});
