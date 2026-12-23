import assert from 'node:assert/strict';
import test from 'node:test';
import { newsRows } from '../../leaderboards/newsbench-forum-ai.ts';
import { vamosRows } from '../../leaderboards/vamos-pro-bench.ts';
import { wbenchLongRows } from '../../leaderboards/wbench-long.ts';
import archive from './newsbench-august-2026.json' with { type: 'json' };
import roster from './vamos-billing-settings.json' with { type: 'json' };

test('NewsBench reuses the earlier intervals only after verifying the complete election table', () => {
  const headers = ['Overall score', 'Accuracy', 'Neutrality', 'Source quality'].map(h => '<option>' + h + '</option>').join('');
  const lis = archive.rows.map(({label, score, metrics: m}) =>
    '<li data-scores="' + JSON.stringify([score, m.factuality, m.neutrality, m.sourceTransparency]) +
    '"><strong>' + label + '</strong><span>' + score + '</span></li>');
  const page = archive.edition + '<section aria-label="NewsBench leaderboard">' + headers + lis.join('') + '</section>';
  const rows = newsRows(page);
  assert.equal(rows.length, 8);
  assert.deepEqual(rows[0].metrics, archive.rows[0].metrics);
  for (const bad of [page.replace(lis[1], lis[0]), page.replace('Accuracy', 'Other'), page.replace(lis[0], ''),
    page.replace(archive.edition, 'Different edition'), page.replace('data-scores="[', 'data-scores="[10,')])
    assert.throws(() => newsRows(bad), /NewsBench/);
});

test('VAmoS keeps the named partner and refuses missing settings, new units and duplicates', () => {
  const tr = (cells: string[]) => '<tr><td>' + cells.join('</td><td>') + '</td></tr>';
  const header = tr(['Voice agent','Model setting','Task completion','Latency','Turns','Barge-in/call','Cost','Type']);
  const body = roster.map(r => tr([r.harness, r.descriptor.replaceAll('→', '&rarr;'), '40%', '1.1s', '12', '0.1', '~$0.2', r.setting]));
  const page = 'VAmoS Billing<table>' + header + body.join('') + '</table>';
  const rows = vamosRows(page);
  assert.equal(rows.length, 24);
  assert.equal(rows.filter(r => r.models?.includes('GPT-5.6 Terra')).length, 2);
  assert.equal(rows.filter(r => r.models?.length === 3).length, 9);
  for (const bad of [page.replace('Billing', 'Pro'), page.replace(body[2], ''), page.replace(body[1], body[0]),
    page.replace('1.1s', '1100ms'), page.replace('GPT-5.6 Terra', 'Other model'), page.replace('40%', '400%')])
    assert.throws(() => vamosRows(bad), /VAmoS/);
});

test('WBench-Long excludes the static baseline and preserves signed scores and the two model sizes', () => {
  const schema = "const columns = ['Excess','RRE','RTE','Speed','Idle','Revisit','Closed','Geometry','Drift','Quality','Degradation','Collapse','Runtime','Latency','Memory']\n" +
    "const modelGroups = [['keys', 'Action-conditioned'], ['pose', 'Pose-conditioned']]\n840 sessions · All durations";
  const all = [-0.57,2,3,4,5,6,7,8,9,10,11,12,13,14,15];
  const rows = Array.from({length: 17}, (_, i) => ({name: i < 2 ? 'LingBot-World 2.0' : 'Model ' + i,
    size: i === 0 ? '1.3B' : '14B', group: i < 6 ? 'keys' : 'pose', scores: {all}}));
  const text = 'const models = ' + JSON.stringify([...rows, {name: 'Static Baseline'}]);
  const results = wbenchLongRows(text, schema);
  assert.equal(results.length, 17);
  assert.equal(results[0].model, 'LingBot-World 2.0 1.3B');
  assert.equal(results[1].model, 'LingBot-World 2.0 14B');
  assert.equal(results[0].score, -0.57);
  assert.equal(results[0].metrics?.revisit, 6);
  assert.equal(results[0].metrics?.memory, 15);
  assert.throws(() => wbenchLongRows(text, schema.replace('RRE', 'RTE')), /WBench-Long/);
  for (const bad of [text.replace('-0.57','null'), text.replace('1.3B','14B'), text.replace('keys','pose'),
    text.replace('Static Baseline','Other'), text + ';alert(1)'])
    assert.throws(() => wbenchLongRows(bad, schema), /WBench-Long/);
});
