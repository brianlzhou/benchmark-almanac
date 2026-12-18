import assert from 'node:assert/strict';
import test from 'node:test';
import board, { parseAVCodeEdit } from '../../leaderboards/avcodeedit.ts';

const page = 'Results for 13 model configurations on the 205-task test subset. Overall audiovisual quality averages VP, SI, DQ, AQ, and AVT.';
const cell = (n: number) => ({ value: n, display: String(n) });
function sample() {
  const fields = {
    VOR: 'Valid Output Rate', TQ: 'Technical Quality', VA: 'Visual Aesthetics',
    MS: 'Motion Smoothness', AS: 'Appearance Stability', PQ: 'Production Quality',
    CU: 'Content Usefulness', SQ: 'Speech Quality', AVC: 'Audiovisual Correspondence',
    AVS: 'Audiovisual Synchronization', IF: 'Instruction Following', FP: 'Fidelity Preservation',
    VP: 'Visual Presentation', SI: 'Structural Integrity', DQ: 'Dynamic Quality', AQ: 'Audio Quality',
    AVT: 'Audio-Video Timing', Overall: 'Overall audiovisual quality',
  };
  return {
    project: { release_counts: { evaluated_model_configurations: 13 } },
    metrics: Object.entries(fields).map(([id, name]) => ({ id, name })),
    baseline: { Overall: cell(4.12) },
    models: Array.from({ length: 13 }, (_, i) => ({
      name: 'Model ' + i, id: 'model-' + i, group: i === 0 ? 'proprietary' : 'open',
      metrics: {
        ...Object.fromEntries(Object.keys(fields).map(k => [k, cell(3)])),
        VOR: cell(0.995), IF: cell(83.22), FP: cell(58.6), TQ: cell(0.125), Overall: cell(2.99),
      },
      qa: { VQA: { IF: cell(89.17), FP: cell(64.55) }, AQA: { IF: cell(79.76), FP: cell(53.56) }, AVQA: { IF: cell(71.68), FP: cell(42.01) } },
    })),
  };
}
const encode = (data: ReturnType<typeof sample>) => 'window.AVCODEEDIT_DATA=' + JSON.stringify(data) + ';';

test('AVCodeEdit ranks the printed quality rating and keeps task percentages and modality results', () => {
  const x = sample();
  x.metrics.reverse();
  const rows = parseAVCodeEdit(page, encode(x));
  assert.equal(rows.length, 13);
  assert.equal(rows[0].score, 2.99);
  assert.equal(rows[0].open, false);
  assert.equal(rows[1].open, true);
  const m = rows[0].metrics!;
  assert.equal(Object.keys(m).length, 23);
  assert.deepEqual([m.vor, m.tq, m.if, m.fp, m.vqaif, m.aqafp, m.avqaif], [99.5, 0.125, 83.22, 58.6, 89.17, 53.56, 71.68]);
  assert.equal(board.stats.fp.name, 'Fidelity Preservation (FP)');
  assert.equal(board.stats.fp.unit, '%');
});

test('AVCodeEdit rejects mismatched fields, scores, duplicate models and changed task coverage', () => {
  for (const damage of [
    (d: ReturnType<typeof sample>) => d.models.pop(),
    (d: ReturnType<typeof sample>) => d.models[1].id = d.models[0].id,
    (d: ReturnType<typeof sample>) => d.models[1].name = d.models[0].name,
    (d: ReturnType<typeof sample>) => d.metrics.find(m => m.id === 'FP')!.name = 'Full Pass Rate',
    (d: ReturnType<typeof sample>) => d.models[0].metrics.Overall = cell(83.22),
    (d: ReturnType<typeof sample>) => d.models[0].metrics.VOR = cell(99.5),
    (d: ReturnType<typeof sample>) => d.models[0].metrics.IF.display = '0',
    (d: ReturnType<typeof sample>) => Reflect.deleteProperty(d.models[0].qa.VQA, 'FP'),
  ]) {
    const x = sample();
    damage(x);
    assert.throws(() => parseAVCodeEdit(page, encode(x)), /AVCodeEdit/);
  }
  assert.throws(() => parseAVCodeEdit(page.replace('205-task', '1,026-task'), encode(sample())));
  assert.throws(() => parseAVCodeEdit(page, encode(sample()) + 'other();'));
});
