import test from 'node:test';
import assert from 'node:assert/strict';
import revision, { indexAsset, indexRows } from '../../leaderboards/new-measure-open-weight-index-2026-12-16.ts';

test('New Measure uses only one same-origin script for open-weight models', () => {
  const path = '/_next/static/chunks/app/indexes/open-weight/page-0123abcd4567ef89.js?dpl=dpl_abc';
  const page = '<script src="' + path + '" async=""></script>';
  assert.equal(indexAsset(page), 'https://newmeasure.ai' + path);
  for (const bad of [page + page, page.replace(path, '/api/'), page.replace(path, '//other.example' + path),
    page.replace('page-', '../page-'), page.replace('dpl_abc', '../data')]) assert.throws(() => indexAsset(bad), /public data/);
});

function fixture() {
  const entries = Array.from({ length: 17 }, (_, i) => {
    const missing = i === 16, name = missing ? 'Inkling-2-Mini' : 'Checkpoint-' + i;
    const tier = i < 6 ? 'tiny' : i < 11 ? 'small' : 'medium';
    const tests = {
      tiny: { jsonschema_bench: 250, ifbench: 263, bfcl_tiny: 250, ragbench_faith: 158 },
      small: { ifbench: 263, bfcl_multi: 250, livecodebench_v6: 155, ragbench_qa: 250 },
      medium: { livecodebench_hard: 116, bfcl_multi: 250, mrcr_8needle: 60, gpqa_diamond: 167 },
    };
    const precision = missing ? null : { score: 50 };
    return {
      id: name.toLowerCase(), name, lab: 'Lab', hfUrl: 'https://huggingface.co/lab/' + name, tier,
      paramsTotalB: i < 6 ? 4 : i < 11 ? 16 : 22, nativePrecision: missing ? 'native_fp4_fp8' : 'bf16',
      pillars: Object.entries(tests[tier]).map(([key, n]) => ({ key, score: 50, n })),
      capability: 50, quantization: { status: missing ? 'native' : 'complete', score: 50, fp8: precision, int4: precision },
      rl: { status: missing ? 'n/a' : i ? 'calculated' : 'assigned_zero', score: missing ? null : 0 },
      safety: 50, safetyScreen: { attacksBlocked: 80, harmlessAnswered: 20, source: 'run200' },
      overall: missing ? null : 40, missingAxes: missing ? ['rl_finetunability'] : [], license: 'other',
    };
  });
  const html = 'Open-weight model index Up to 4B Tiny 4–16B Small 16–50B Medium ' +
    'Capability 40 % Quantization 20 % RL Fine-tuning 20 % Safety 20 % Two safety axes 50% each ' +
    'WildJailbreak · 200 prompts OR-Bench-Hard · 200 prompts S = (WildJailbreak + OR-Bench-Hard) / 2 ' +
    'All 17 checkpoints run at native precision 16 ranked models ' +
    entries.slice(0, 6).map((e, i) => e.name + ' # ' + (i + 1) + ' Tiny 40.0').join(' ') + ' ' +
    entries.slice(11, 16).map((e, i) => (i + 1) + ' ' + e.name + ' ↗ (opens the model page) Lab 40.0').join(' ') + ' end';
  const data = { slug: 'open-weight', version: 'v1', schemaVersion: '1.2', generatedAt: '2026-12-16T11:24:40.406707+00:00',
    source: 'index_results_reference_v4.json', segments: ['tiny', 'small', 'medium'], entries,
    overallFormula: '0.40 * capability + 0.20 * quantization + 0.20 * rl_finetunability + 0.20 * safety' };
  return { html, asset: "JSON.parse('" + JSON.stringify(data) + "')" };
}

test('New Measure keeps published zeros, excludes the incomplete checkpoint and rejects mixing revisions', () => {
  const { html, asset } = fixture();
  const rows = indexRows(html, asset);
  assert.equal(rows.length, 16);
  assert.equal(rows[0].metrics?.rl, 0);
  assert.equal(rows[0].metrics?.attacksBlocked, 80);
  assert.equal(rows[0].score, 40);
  assert(!rows.some(r => r.model === 'Inkling-2-Mini'));
  for (const [a, b] of [['Two safety axes', 'Four safety axes'], ['16 ranked', '17 ranked'], ['Tiny 40.0', 'Tiny 40.1'],
    ['4–16B', '4–12B'], ['200 prompts', '100 prompts']]) assert.throws(() => indexRows(html.replace(a, b), asset));
  for (const [a, b] of [['"overall":null', '"overall":40'], ['"overall":40', '"overall":39.9'], ['assigned_zero', 'n/a'],
    ['"score":0', '"score":1'], ['1.2', '1.3'], ['2026-12-16', '2026-12-15'], ['0.40 *', '0.45 *'],
    ['"attacksBlocked":80', '"attacksBlocked":81'], ['"n":250', '"n":249'], ['"tier":"tiny"', '"tier":"medium"'],
    ['"Checkpoint-1"', '"Checkpoint-0"'], ['huggingface.co', 'other.example']]) {
    assert.notEqual(asset.replace(a, b), asset);
    assert.throws(() => indexRows(html, asset.replace(a, b)));
  }
  assert.throws(() => indexRows(html, asset + asset), /index data/);
});

test('New Measure treats the Large table as a separate edition and locks the reviewed smaller tiers', () => {
  const { asset } = fixture();
  const html = 'Open-weight model index Up to 4B Tiny 4–16B Small 16–50B Medium 50–150B Large ' +
    'Large models · 50–150B Overall score Code 40 % Knowledge work 40 % Alignment 20 %';
  const labels = '"slug":"open-weight-large" name:"Capability",weight:40 name:"Quantization",weight:20 ' +
    'name:"RL Fine-tuning",weight:20 name:"Safety",weight:20 title:"Two safety axes",aside:"50% each" ' +
    'WildJailbreak \\xb7 200 prompts OR-Bench-Hard \\xb7 200 prompts S = (WildJailbreak + OR-Bench-Hard) / 2 ' +
    'All 17 checkpoints run at native precision';
  assert.throws(() => indexRows(html, asset), /tiered edition/);
  assert.throws(() => indexRows(html, labels), /index data/);
  assert.throws(() => indexRows(html, asset + labels), /previously verified/);
  assert.throws(() => indexRows(html, asset + labels.replace('200 prompts', '201 prompts')), /tiered edition/);
});

test('New Measure never uses the Frontier ranking or a different small-tier release as a fallback', () => {
  const { asset } = fixture();
  const html = 'Open-weight model index Up to 4B Tiny 4–16B Small 16–50B Medium 50–150B Large Over 150B Frontier ' +
    'Frontier models · Over 150B Overall score Coding & science 40 % Cyber 20 % Alignment 20 % Knowledge work 20 %';
  const labels = '"slug":"open-weight-frontier" "slug":"open-weight-large" name:"Capability",weight:40 ' +
    'name:"Quantization",weight:20 name:"RL Fine-tuning",weight:20 name:"Safety",weight:20 ' +
    'title:"Two safety axes",aside:"50% each" WildJailbreak \\xb7 200 prompts OR-Bench-Hard \\xb7 200 prompts ' +
    'S = (WildJailbreak + OR-Bench-Hard) / 2 All 17 checkpoints run at native precision';
  const candidate = labels + asset;
  const pending = 'Open-weight model index Up to 4B Tiny Phones and laptops 4–16B Small Laptops and gaming PCs ' +
    '16–50B Medium Workstations and single GPUs 50–150B Large Single servers Coming soon Frontier Multi-GPU servers ' +
    'Large models · 50–150B Overall score Code 40 % Knowledge work 40 % Alignment 20 %';
  const smaller = candidate.replace('"slug":"open-weight-frontier"', '');
  assert.equal(revision.retainParticipants, true);
  assert.throws(() => indexRows(pending, smaller), /previously verified/);
  assert.throws(() => indexRows(pending, candidate), /default tier/);
  for (const bad of [pending + ' Over 150B Frontier', pending.replace('work 40', 'work 30'),
    pending + ' Tiny models · 0–4B Overall score']) assert.throws(() => indexRows(bad, smaller), /tier labels/);

  assert.throws(() => indexRows(html, labels), /index data/);
  assert.throws(() => indexRows(html, candidate), /previously verified/);
  assert.throws(() => indexRows(html, candidate + asset), /index data/);
  assert.throws(() => indexRows(html, candidate + '"slug":"open-weight-frontier"'), /Frontier edition/);
  assert.throws(() => indexRows(html.replace('40 %', '50 %'), candidate), /Frontier edition/);
  assert.throws(() => indexRows(html.replace('Frontier models', 'New models'), candidate), /default tier/);
  assert.throws(() => indexRows(html + ' Large models · 50–150B Overall score', candidate), /Frontier edition/);
  assert.throws(() => indexRows(html + ' Medium models · 16–50B Overall score', candidate), /tiered edition/);
  assert.throws(() => indexRows(html, candidate.replace('weight:20', 'weight:25')), /tiered edition/);
});
