import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { kernelRank } from '../../leaderboards/kernelrank.ts';
import { agencyRows } from '../../leaderboards/sensorimotor-agency-matching.ts';
import sight, { sightResults } from '../../leaderboards/sight-bench.ts';
import wind, { windResults } from '../../leaderboards/windbench.ts';
import { visualGymRows } from './visualgym-ladder.ts';

function kernelData(): Parameters<typeof kernelRank> {
  const models = ['Gemini 4 Neon', 'GPT-6.2 Astra', 'Qwen4 Max', 'DeepSeek V4.1 Flash',
    'Kimi K3.1 Pro', 'GLM-5.3', 'MiniMax M4', 'MiniMax M3.1 Flash'];
  const backends = [['overall', 'Overall'], ['rtx', 'RTX PRO 6000'], ['zhenwu', 'Zhenwu 810E'], ['ascend', 'Ascend 950PR']];
  const entries = backends.flatMap(([backend]) => models.map((model, i) => {
    const overall = backend === 'overall';
    return { backend, model, rank: i + 1, score: 60 - i, speed: 40, savings: 50, correctness: 20 - i,
      tasks: overall ? 60 : 20, passed: overall ? 60 : 20, cost: overall ? 2 : null };
  }));
  const history = Object.fromEntries(backends.slice(1).map(([key], j) => [key,
    [...models].reverse().map(model => ({
      model, cost: j + 1, candidate: Array.from({ length: 81 }, (_, i) => i / 100),
      tokens: [0.1, model === models[0] ? null : 0.8],
    }))]));
  return [{ backends, entries }, history, '2026-12-17'];
}

test('KernelRank links devices by name and keeps blank token checkpoints distinct from zero', () => {
  const { rows, tables } = kernelRank(...kernelData());
  assert.equal(rows.length, 8);
  assert.equal(rows[0].setting, 'medium');
  assert.equal(rows[0].score, 60);
  assert.equal(rows[0].cost, 2);
  assert.equal(rows[0].metrics?.ascendCost, 3);
  assert.equal(rows[0].metrics?.overallSpeedup, 2);
  assert.equal(tables.kernelrank.length, 27);
  assert.deepEqual(tables.kernelrank[0].rows[0].values, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(tables.kernelrank[8].rows.at(-1)?.values, [80, 10, null]);
});

test('KernelRank rejects incomplete or inconsistent results and search histories', () => {
  const bad: ((...args: Parameters<typeof kernelRank>) => void)[] = [
    d => d.entries.pop(), d => d.entries[0].model = d.entries[1].model,
    d => d.entries[0].rank = 2, d => d.entries[0].passed--, d => d.entries[0].score++,
    d => d.entries[8].tasks++, d => d.backends.pop(),
    (_, h) => h.rtx.pop(), (_, h) => h.ascend[0].cost++, (_, h) => h.rtx[0].candidate.pop(),
    (_, h) => h.rtx[0].candidate[20] = 0, (_, h) => h.zhenwu[0].tokens[1] = 1.2,
  ];
  for (const change of bad) {
    const args = kernelData();
    change(...args);
    assert.throws(() => kernelRank(...args), /KernelRank/);
  }
});

function windData() {
  const names = ['Claude Opus 5.5', 'GPT-6.1-Sol', 'Kimi-K3.1-Pro', 'Qwen3.8-Max', 'DeepSeek-V4.1-Flash',
    'Grok 4.7', 'GLM-5.3', 'Qwen3.5-9B', 'Qwen3.5-4B', 'Qwen3-8B'];
  const fields = ['model', 'category', 'overall_pct', 'ci_low_pct', 'ci_high_pct', 'calculation_pct', 'choice_pct',
    'median_tokens', 'mean_tokens', 'p90_tokens', 'wrong_to_correct_ratio', 'condition_or_per_doubling',
    ...Object.keys(wind.parts!).slice(2)];
  const rows = names.map((name, i) => [name, i < 7 ? 'Frontier' : 'Small open-source',
    81, 79, 83, 80, 88, ...(i === 1 ? ['', '', ''] : [90, 100, 120]), '', 0.718, ...Array(10).fill(81)].join(','));
  return [fields.join(','), ...rows].join('\n');
}

test('WindBench retains unknown token counts and the published category and subject scores', () => {
  const rows = windResults(windData());
  assert.equal(rows.length, 10);
  assert.equal(rows[0].score, 81);
  assert.equal(rows[0].metrics?.choice_pct, 88);
  assert.equal(rows[0].metrics?.condition_or_per_doubling, 0.718);
  assert.equal(rows[0].tokens, 100);
  assert.equal(rows[1].tokens, undefined);
  assert.equal(rows[1].metrics?.p90_tokens, undefined);
  assert.equal(rows[7].setting, 'thinking');
});

test('WindBench rejects duplicate models, shifted columns, inconsistent totals and partial token data', () => {
  const input = windData();
  for (const [from, to] of [['Grok 4.7', 'GLM-5.3'], ['ci_low_pct', 'CI'], ['79,83', '82,83'],
    ['80,88', '88,80'], ['81,81', '80,81'], ['90,100,120', '90,,120'], ['Frontier', 'Small open-source']]) {
    assert.throws(() => windResults(input.replace(from, to)), /WindBench/);
  }
});

test('fixed arXiv tables reject missing figures and changed results under the same anchor', () => {
  const markdown = 'SIGHT-Bench Leaderboard\n|Model / configuration|GC|SC|VA|WF|TN|Overall|\n|A|1|1|1|1|1|1|';
  for (const html of ['', ...['Sx3.T3', 'S4.T2', 'A5.T7'].map(id =>
    '<figure class="ltx_table" id="' + id + '"><table><tr><td>Edited</td></tr></table></figure>')]) {
    assert.throws(() => agencyRows(html), /Sensorimotor Agency Matching Sx3.T3/);
    assert.throws(() => visualGymRows(html, 'full'), /VisualGym-Ladder table S4.T2/);
    assert.throws(() => visualGymRows(html, 'mini'), /VisualGym-Ladder table A5.T7/);
    assert.throws(() => sightResults(markdown, html), /SIGHT-Bench S4.T2/);
  }
  assert.throws(() => sightResults('', ''), /Missing SIGHT-Bench leaderboard/);
});

function stored(id: string) {
  const file = new URL('../../../data/scores/rows/' + id[0] + '.json', import.meta.url);
  const data = JSON.parse(readFileSync(file, 'utf8'));
  type Row = [string, string, string | null, string | null, number, string, unknown, unknown,
    Record<string, number>, { low?: number; high?: number; trials?: number }?];
  const select = (rows: Row[]) => rows.filter(r => r[0] === id);
  return { tracked: select(data.rows), unlisted: select(data.others) };
}

test('VisualGym keeps the two question sets, token budgets and trained checkpoints distinct', () => {
  for (const [id, count, score, sd] of [['full', 17, 85.09, 0.11], ['mini', 18, 89.7, 0.3]] as const) {
    const { tracked, unlisted } = stored('visualgym-ladder-' + id);
    const rows = [...tracked, ...unlisted];
    assert.equal(rows.length, count);
    assert.equal(rows.filter(r => r[2] === '16,384 output tokens').length, 2);
    assert.equal(rows.filter(r => r[2] === '8,192 output tokens').length, count - 2);
    assert.equal(rows.filter(r => r[9]?.trials === 5).length, count);
    assert.equal(unlisted.filter(r => r[1].includes('adaptive schedule')).length, 2);
    const gpt = tracked.find(r => r[1] === 'gpt-6-astra')!;
    assert.equal(gpt[4], score);
    assert.equal(gpt[8].sd, sd);
  }
});

test('Sensorimotor Agency Matching joins the environments without ranking the controls', () => {
  const { tracked, unlisted } = stored('sensorimotor-agency-matching');
  assert.equal(tracked.length + unlisted.length, 15);
  assert.ok([...tracked, ...unlisted].every(r => !/^(human|random)$/i.test(r[1])));
  const gpt = tracked.find(r => r[1] === 'gpt-5')!;
  const m = gpt[8];
  assert.deepEqual([gpt[4], m.gridOverall, m.rtsOverall, m.physOverall], [0.508, 0.527, 0.4, 0.598]);
});

test('SIGHT-Bench distinguishes direct runs from external agents and preserves missing intervals', () => {
  assert.deepEqual(sight.reference, ['VLMEvalKit']);
  assert.equal(sight.harnesses, 'system');
  const { tracked, unlisted } = stored('sight-bench');
  const rows = [...tracked, ...unlisted];
  const by = (h: string) => rows.filter(r => r[3] === h);
  assert.equal(by('pySpatial').length, 6);
  assert.equal(by('SpatialClaw').length, 2);
  const high = by('VLMEvalKit').find(r => r[2] === 'high-effort')!;
  assert.equal(high[9]?.low, undefined);
  assert.equal(high[8].CRD, undefined);
  assert.equal(by('VLMEvalKit').filter(r => r[9]?.low != null && r[8].CRD != null).length, 38);
  const qwen = rows.filter(r => r[1] === 'qwen-3-8-27b');
  assert.deepEqual(Object.fromEntries(qwen.map(r => [r[3], r[4]])), { VLMEvalKit: 51.6, pySpatial: 52.5, SpatialClaw: 61.6 });
});
