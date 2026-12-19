import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { propsSnapshot } from '../../leaderboards/props.ts';

// Use the board's system names with synthetic values. Phase A has a much higher
// score than the full test to expose accidental joins on the model name.
const common = {
  'Reference': ['Ground-truth frames', 'Copy frame 0', 'Copy previous frame'],
  'Unified multimodal models': ['SenseNova-U1.5', 'Emu3.5', 'BAGEL', 'HiDream-O1', 'LLaDA2-Uni', 'OmniGen2', 'Lumina-DiMOO', 'Janus-Pro', 'Show-o2'],
  'Image generators and editors': ['FLUX.3-klein', 'FLUX.2-klein', 'VINCIE', 'Qwen-Image-2.1', 'FLUX.2-dev', 'FireRed-Edit', 'Qwen-Image-Edit', 'FLUX.1-Kontext'],
  'Agents (open planner + editor)': ['Qwen3.8 + Qwen-Image-Edit', 'Qwen3.8 + Qwen-Image-2.1'],
  'Keyframe-conditioned video models': ['LTX-2.5', 'Wan-VACE', 'StoryMem', 'HunyuanVideo-I2V', 'Wan-TI2V', 'Wan-I2V'],
  'Fine-tuned on PROPS-Train': ['SenseNova-U1.5 + PROPS-Train', 'BAGEL + PROPS-Train', 'Qwen-Image-2.1 + PROPS-Train (LoRA)', 'Qwen-Image-Edit + PROPS-Train (LoRA)'],
};
const extra = {
  'Closed image generators': ['Nano Banana 2', 'Seedream 5', 'Nano Banana Pro'],
  'Agents with a closed planner or editor': ['GPT-5.6 + GPT Image 2.5', 'Qwen3.8-Max + Qwen-Image-Edit', 'Gemini-3.1-Pro + Qwen-Image-Edit', 'Kimi-K3 + Qwen-Image-Edit', 'GPT-5.6 + Qwen-Image-Edit', 'Gemini-3.1-Pro + Qwen-Image-2.1', 'Kimi-K3 (no images) + Qwen-Image-Edit', 'Qwen3.8 + GPT Image 2.5'],
  'Agents with a smaller open planner or another open editor': ['Qwen3.8 + FLUX.3-klein', 'Qwen3.5-9B + FLUX.3-klein', 'Qwen3.5-9B + Qwen-Image-Edit', 'Qwen3.5-9B + FLUX.3-klein, no upsampler'],
};
function table(scope: string, groups: Record<string, string[]>, score: string) {
  const lines = [
    '## ' + scope,
    '| System | Overall | Recall | Resist | Reuse | Start | Mid | Far | Stale | Intercut | Lookalike | Own | Replaced | Follow | Exec |',
    '|---|' + '---:|'.repeat(14),
  ];
  for (const [group, names] of Object.entries(groups)) {
    lines.push('| *' + group + '* |' + ' |'.repeat(14));
    for (const name of names) {
      const result = name === 'Ground-truth frames' ? '100.0 <sub>[100.0, 100.0]</sub>' :
        name === 'Janus-Pro' ? '0.0 <sub>[0.0, 0.0]</sub>' : score;
      const parts = scope.startsWith('Full') ? '45.9 | 31.1 | 41.2 | 2.1 | 44.9 | 36.6 | 23.5 | 2.4' :
        '45.3 | 33.3 | 42.7 | 4.0 | 52.0 | 37.3 | 28.0 | 8.0';
      lines.push('| ' + name + ' | ' + result + ' | 10 | 20 | 30 | ' + parts + ' | 60.13 | 70.8 |');
    }
  }
  return lines.join('\n');
}
const fixture = [
  'Pass rates of pairs in %. Overall is the mean of the three groups.',
  '95% interval from a bootstrap over source-video clusters. Follow and Exec are diagnostic rates over sides.',
  table('Full benchmark (2,257 pairs, open systems)', common, '17.123456 <sub>[15.26, 19.812345]</sub>'),
  table('Phase A (600 pairs, every system)', { ...common, ...extra }, '91 <sub>[89, 93]</sub>'),
].join('\n');
const parse = (text: string) => propsSnapshot(text, '2026-12-18');

test('PROPS ranks only the full test and retains source precision including zero-width intervals', () => {
  const { rows, tables } = parse(fixture);
  assert.equal(rows.length, 29);
  assert.ok(!rows.some(r => r.score === 91 || r.model.startsWith('Copy') || r.model === 'Ground-truth frames'));
  assert.deepEqual([rows[0].score, rows[0].low, rows[0].high], [17.123456, 15.26, 19.812345]);
  assert.equal(rows[0].preserveSourceNumbers, true);
  assert.deepEqual(rows[0].metrics, {
    recall: 10, resist: 20, reuse: 30, start: 45.9, mid: 31.1, far: 41.2, stale: 2.1, intercut: 44.9,
    lookalike: 36.6, own: 23.5, replaced: 2.4, follow: 60.13, exec: 70.8,
  });
  assert.deepEqual(tables.props.map(t => [t.key, t.rows.length]), [['full-intervals', 32], ['phase-a-intervals', 47]]);
  assert.deepEqual(tables.props[0].rows.find(r => r.label === 'Janus-Pro')?.values, [0, 0, 0, 60.13, 70.8]);
  assert.deepEqual(tables.props[1].rows.find(r => r.label === 'GPT-5.6 + GPT Image 2.5')?.values, [91, 89, 93, 60.13, 70.8]);
});

test('PROPS distinguishes planner blends, fine-tunes and checkpoint names', () => {
  const rows = parse(fixture).rows;
  assert.deepEqual(rows.filter(r => r.models).map(r => r.models), [
    ['Qwen3.8-27B', 'Qwen-Image-Edit'], ['Qwen3.8-27B', 'Qwen-Image-2.1'],
  ]);
  assert.equal(rows.filter(r => r.model.includes('PROPS-Train')).length, 4);
  assert.ok(rows.some(r => r.model.includes('distilled LoRA')));
  assert.equal(board.aliases?.['Qwen-Image-Edit'], 'qwen-image-edit-2511');
  assert.equal(board.aliases?.BAGEL, 'bagel-7b-mot');
});

test('PROPS rejects split, identity, scale, interval, column and coverage drift', () => {
  for (const changed of [
    fixture.replace('2,257', '600'), fixture.replace('600 pairs', '500 pairs'),
    fixture.replace('Full benchmark', 'Phase A'), fixture.replace('Pass rates of pairs in %', 'Pass rates of sides in %'),
    fixture.replace('Recall | Resist', 'Resist | Recall'), fixture.replace('95%', '90%'),
    fixture.replace('17.123456', '17.123456000000000001'), fixture.replace('17.123456', 'null'),
    fixture.replace('45.3 | 33.3', '0.453 | 0.333'), fixture.replace('31.1 | 41.2', '0.311 | 0.412'),
    fixture.replace('15.26', '18'), fixture.replace('19.812345', '101'), fixture.replace('60.13', '60 + 0.13'),
    fixture.replace('100.0 <sub>[100.0, 100.0]', '1.0 <sub>[1.0, 1.0]'),
    fixture.replace('BAGEL', 'HiDream-O1'), fixture.replace('Nano Banana 2', 'Another model'),
    fixture.replace('LTX-2.5', 'GPT-5.6 + GPT Image 2.5'), fixture.replace(/^\| VINCIE .*$/m, ''),
    fixture.replace(/^\| Nano Banana Pro .*$/m, ''), fixture + '\n## Other',
  ]) assert.throws(() => parse(changed));
});
