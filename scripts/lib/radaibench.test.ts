import assert from 'node:assert/strict';
import test from 'node:test';
import radaibench, { imagingRows } from '../leaderboards/radaibench.ts';
import { makeResolver } from './models.ts';
import { scoreValues } from './score-precision.ts';

// Synthetic scores and manifests, with the release's model IDs and track sizes.
const roster = [
  ['gpt-6.3-astra', 'GPT-6.3 Astra', 'gpt-6-3-astra'],
  ['gpt-6.2-astra', 'GPT-6.2 Astra', 'gpt-6-2-astra'],
  ['gpt-6.2-sol', 'GPT-6.2 Sol', 'gpt-6-2-sol'],
  ['claude-fable-5-2', 'Claude Fable 5.2', 'claude-fable-5-2'],
  ['gemini-4-neon', 'Gemini 4 Neon', 'gemini-4-neon'],
  ['claude-opus-5-5', 'Claude Opus 5.5', 'claude-opus-5-5'],
  ['claude-sonnet-5-5', 'Claude Sonnet 5.5', 'claude-sonnet-5-5'],
  ['google/medgemma-2-26B-A4B-it', 'MedGemma 2 26B MoE', 'medgemma-2-26b'],
];
const sizes = {
  xray_msk_fracture: 100, xray_chest_multi: 120, mri_lumbar_spider: 30,
  mri_knee_skm_tea: 36, ct_chest_rate: 30, ct_abdomen_merlin: 40,
};

function aggregate() {
  const rows = roster.map(([model_name, label], i) => ({
    model_name, display_name: label + (i === 7 ? ' (Thinking)' : ' (High)'), tracks_completed: 6,
    overall_auc: 0.70005 + i / 100, avg_ece: 0.1,
    xray_msk_fracture: 0.6001 + i / 100, xray_chest_multi: 0.8 + i / 100, mri_lumbar_spider: 0.7 + i / 100,
    mri_knee_skm_tea: 0.7001 + i / 100, ct_chest_rate: 0.7 + i / 100, ct_abdomen_merlin: 0.7 + i / 100,
  }));
  const ids = Object.keys(sizes) as (keyof typeof sizes)[];
  const tracks = ids.map((id, i) => ({
    track: { id },
    entries: rows.map(r => ({
      model_name: r.model_name, display_name: r.display_name, cases_total: sizes[id], cases_valid: sizes[id],
      manifest_sha256: String(i).repeat(64), metrics: { macro_roc_auc: r[id] },
    })).reverse(),
  }));
  return {
    release_version: '2026.12.21', overall_imaging: { active_tracks: ids.map(id => ({ id })), rows },
    overall_full_reports: { rows: [{ ...rows[0], overall_auc: 0.99 }] }, tracks: tracks.reverse(),
  };
}

test('RadAIBench keeps only the published imaging AUC and exact effort for all eight models', () => {
  const data = aggregate();
  const rows = imagingRows(data);
  const resolve = makeResolver();
  assert.equal(rows.length, 8);
  for (const [i, row] of rows.entries()) {
    const expected = data.overall_imaging.rows[i];
    assert.deepEqual(row, { model: expected.model_name, setting: i === 7 ? 'Thinking' : 'High',
      score: expected.overall_auc, preserveSourceNumbers: true });
    assert.equal(scoreValues(row, false).score, expected.overall_auc);
    assert.equal(resolve(row.model)?.id, roster[i][2]);
  }
});

test('RadAIBench rejects a different release, incomplete coverage and ambiguous identities', () => {
  const input = aggregate();
  const imaging = input.overall_imaging;
  const [first, ...others] = imaging.rows;
  for (const change of [
    { tracks_completed: 5 }, { model_name: 'gpt-6.3-sol' }, { display_name: 'GPT-6.3 Astra (Low)' },
    { model_name: others[0].model_name }, { overall_auc: -1 }, { overall_auc: 87 },
    { overall_auc: NaN }, { overall_auc: Infinity }, { overall_auc: '0.8' }, { overall_auc: null },
  ]) {
    const rows = [Object.assign({ ...first }, change), ...others];
    assert.throws(() => imagingRows({ ...input, overall_imaging: { ...imaging, rows } }), /RadAIBench/);
  }
  assert.throws(() => imagingRows({ ...input, release_version: '2026.12.22' }), /release/);
  assert.throws(() => imagingRows({ ...input, overall_imaging: { ...imaging, rows: others } }), /release/);
  imaging.active_tracks[0] = imaging.active_tracks[1];
  assert.throws(() => imagingRows(input), /track/);
});

test('RadAIBench requires matching model, effort, split, denominator and track AUC', () => {
  for (const change of [
    { model_name: 'missing' }, { display_name: 'MedGemma 2 26B MoE (High)' },
    { manifest_sha256: 'f'.repeat(64) }, { cases_total: 41 }, { cases_valid: 39 },
    { metrics: { macro_roc_auc: 0.9 } },
  ]) {
    const input = aggregate();
    Object.assign(input.tracks[0].entries[1], change);
    assert.throws(() => imagingRows(input), /mismatch/);
  }
  const input = aggregate();
  input.tracks[0].entries[0] = input.tracks[0].entries[1];
  assert.throws(() => imagingRows(input), /duplicate/);
  input.tracks.pop();
  assert.throws(() => imagingRows(input), /track/);
});

test('RadAIBench refuses even a valid replacement body at the pinned aggregate URL', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, radaibench.feed);
    assert.equal(init.redirect, 'error');
    assert.equal(init.credentials, 'omit');
    return Response.json(aggregate());
  });
  await assert.rejects(radaibench.fetch(), /pinned aggregate changed/);
  assert.equal(mock.mock.callCount(), 1);
});
