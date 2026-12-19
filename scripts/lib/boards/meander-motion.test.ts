import { test } from 'node:test';
import assert from 'node:assert/strict';
import { meanderRows } from '../../leaderboards/meander-motion.ts';

const page = 'src="main.js?v=6" id="findings" id="f1-chart" Chance (25%) ' +
  'Full 12K benchmark, 12 frames per video. † degenerate: collapses onto one option letter on multi-video items.';
const models = [
  'Gemini 4 Argon', 'Gemini 3.6 Flash', 'Gemini 3.5 Flash', 'Gemini 3.1 Flash Lite',
  'GPT-6-luna', 'GPT-5.6-luna', 'GPT-4.1 Mini', 'Claude Sonnet 5.5', 'Claude Haiku 5.5',
  'Qwen 3.8 27B', 'Qwen3-VL-30B-A3B', 'Gemma4-26B-A4B', 'Qwen3-VL-8B', 'Qwen3-VL-4B',
  'Gemma4-12B', 'Gemma3-12B', 'Gemma3-4B', 'InternVL3-8B', 'Qwen2.5-VL-7B†',
];
const fixture = [
  '// [name, proprietary?, App, Cam, E-E, RealCam, RealE-E, V2T-Cam, V2T-Ego, Overall] (full benchmark, %)',
  'const MODELS = [',
  ...models.map((name, i) => "['" + name + "', " + (i < 9 ? 1 : 0) + ", 0.0, 20, 30, 40, 50, 60, 70, 48.32189],"),
  '];', "label: 'Overall (11 categories)', color: C.ink, i: 9", "v: m[sp.i], chance: 25, unit: '%'",
].join('\n');

test('MEANDER keeps Overall separate from the seven listed parts and preserves the frame exceptions', () => {
  const rows = meanderRows(page, fixture);
  assert.equal(rows.length, 19);
  assert.equal(rows[0].score, 48.32189);
  assert.equal(rows[0].preserveSourceNumbers, true);
  assert.deepEqual(rows[0].metrics, { appearance: 0, camera: 20, egoExo: 30, realCamera: 40, realEgoExo: 50, textCamera: 60, textEgo: 70 });
  assert.equal(rows[0].open, false);
  assert.equal(rows[18].model, 'Qwen2.5-VL-7B');
  assert.equal(rows[18].open, true);
  assert.equal(rows.filter(r => r.setting?.includes('six')).length, 5);
});

test('MEANDER rejects wrong splits, omitted rows, missing Overall, model and unit changes', () => {
  for (const script of [
    fixture.replace('11 categories', '5 categories'), fixture.replace('i: 9', 'i: 8'),
    fixture.replace(/^\['GPT-4.1 Mini'.*$/m, ''), fixture.replace(', 48.32189', ''),
    fixture.replace('Gemini 4 Argon', 'Gemini 3.6 Flash'), fixture.replace('Argon\', 1', 'Argon\', 0'),
    fixture.replace('40, 50', '0.21, 0.31'), fixture.replace('48.32189', '111'), fixture.replace('48.32189', '48.32189000000000007'),
    fixture.replace('48.32189', '2 * 24'), fixture.replace('full benchmark, %', 'balanced subset, %'),
    fixture + '\n' + fixture,
  ]) assert.throws(() => meanderRows(page, script));
  assert.throws(() => meanderRows(page.replace('v=6', 'v=7'), fixture));
});
