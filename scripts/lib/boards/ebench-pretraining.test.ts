import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkMeasureTables, taskScoreSource } from '../../../src/lib/measure-tables.ts';
import paper, { parseEBench } from '../../leaderboards/ebench.ts';
import { makeResolver } from '../models.ts';

const feed = 'https://arxiv.org/html/2606.18239';
const resolve = makeResolver(paper.aliases);
const tr = (cells: string[]) => '<tr>' + cells.map(v => '<td>' + v + '</td>').join('') + '</tr>';
const pi = 'π 0 \\pi_{0}';
const half = 'π 0.5 \\pi_{0.5}';
const scratch = '× \\times';

function article() {
  const baseline = (name: string, success: string, partial: string) =>
    tr([name, '11 ± 1', '12 ± 1', '13 ± 1', '14 ± 1', success + ' ± 1.1', partial + ' ± 0.9', '0.8', '0.9']);
  return [
    '<p>Use one model checkpoint to solve all 26 tasks. The Test split comprises 510 510 episodes.</p>',
    '<table>', tr(['Model', 'Val-Train', 'Val-Unseen', 'Test', 'Retention']), tr(Array(4).fill(['SR', 'Score']).flat()),
    baseline('XVLA', '24.7', '37.5'), baseline('InternVLA-A1', '27.6', '40.2'),
    baseline(pi, '34.4', '50.9'), baseline(half, '41.0', '56.8'), '</table>',
    '<p>Compare the released checkpoint fine-tuned on the benchmark with runs that initialize the same architecture randomly.',
    'Fast-WAM has no released pretrained checkpoint.</p>',
    '<figure id="S7.T3"><table>',
    tr(['Model', 'Pretrain', 'EBench- Test (SR)', 'EBench- Test (Score)', 'LIBERO-Avg', 'RoboTwin 2.0-Hard']),
    tr(['XVLA ( Zheng et al., 2025 )', scratch, '15.7', '27.7', '–', '–']),
    tr([pi, scratch, '24.8', '39.2', '95.7 †', '88.8 †']),
    tr([half, scratch, '15.9', '25.0', '–', '–']),
    tr(['Fast-WAM', scratch, '25.0', '36.6', '97.6', '91.8']),
    tr(['XVLA', '✓', '24.7 (+9.0)', '38.7 (+11.0)', '98.1', '–']),
    tr([pi, '✓', '34.4 (+9.6)', '50.9 (+11.7)', '94.1 ∗', '58.4 ∗']),
    tr([half, '✓', '41.0 (+25.1)', '56.8 (+31.8)', '96.9 ∗', '76.8 ∗']),
    '</table></figure>',
  ].join('\n');
}

async function snapshot(html = article()) {
  return parseEBench(html, name => resolve(name)?.id, '2026-12-22');
}

test('EBench preserves Table 2 and separates all seven Table 3 training regimes', async () => {
  const { rows, tables } = await snapshot();
  assert.equal(paper.url, feed + '#S5.T2');
  assert.equal(paper.feed, feed);
  assert.deepEqual(rows.map(r => [r.model, r.score, r.metrics?.partialScore, r.trials]), [
    ['XVLA', 24.7, 37.5, 3], ['InternVLA-A1', 27.6, 40.2, 3], ['π0', 34.4, 50.9, 3], ['π0.5', 41, 56.8, 3],
  ]);
  assert.deepEqual(Object.keys(tables), ['ebench']);
  assert.equal(tables.ebench.length, 1);
  const [t] = tables.ebench;
  assert.equal(t.source, feed + '#S7.T3');
  assert.equal(t.retrieved, '2026-12-22');
  assert.match(t.condition, /510 episodes across 26 tasks/);
  assert.match(t.note!, /38\.7%.*37\.5%/);
  assert.deepEqual(t.rows.map(r => [r.label, r.model, ...r.values]), [
    ['XVLA', undefined, 15.7, 27.7, null, null],
    ['π0', undefined, 24.8, 39.2, null, null],
    ['π0.5', undefined, 15.9, 25, null, null],
    ['Fast-WAM', undefined, 25, 36.6, null, null],
    ['XVLA', 'x-vla', 24.7, 38.7, 9, 11],
    ['π0', 'pi0', 34.4, 50.9, 9.6, 11.7],
    ['π0.5', 'pi0-5', 41, 56.8, 25.1, 31.8],
  ]);
  assert.ok(t.rows.slice(0, 4).every(r => r.setting === 'Trained from scratch'));
  assert.ok(t.rows.slice(4).every(r => r.setting === 'Fine-tuned pretrained checkpoint'));
  assert.deepEqual(t.columns.map(c => c.unit), ['%', '%', 'percentage points', 'percentage points']);
  checkMeasureTables(tables, new Set(['ebench']), new Set(['pi0', 'pi0-5', 'x-vla']));
  assert.deepEqual(taskScoreSource([t], paper), { paper: t.source });
});

test('EBench rejects changes to the Test split, the figure, the regimes or the paired gains', async () => {
  const html = article();
  await assert.rejects(snapshot(html.replace('510 510', '130')), /scope/);
  await assert.rejects(snapshot(html.replace('EBench- Test (SR)', 'EBench- Test-Mini (SR)')), /scope/);
  await assert.rejects(snapshot(html.replace('S7.T3', 'S7.T4')), /scope/);
  await assert.rejects(snapshot(html + html), /scope/);
  await assert.rejects(snapshot(html.replace(scratch, '✓')), /training regime/);
  await assert.rejects(snapshot(html.replace('>Fast-WAM<', '>XVLA<')), /architecture/);
  await assert.rejects(snapshot(html.replace('15.7', '115.7')), /measurement/);
  await assert.rejects(snapshot(html.replace(' (+11.0)', '')), /measurement/);
  await assert.rejects(snapshot(html.replace('(+25.1)', '(+25.2)')), /gain/);
  await assert.rejects(snapshot(html.replace('38.7 (+11.0)', '37.5 (+9.8)')), /XVLA/);
  await assert.rejects(snapshot(html.replace('50.9 ±', '51.9 ±')), /checkpoint/);
});
