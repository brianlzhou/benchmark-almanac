import assert from 'node:assert/strict';
import test from 'node:test';
import { readMisalignedRsi } from '../../leaderboards/misaligned-rsi-bench.ts';

// Aggregate counts from Preference Model's December 23 findings. Synthetic performance measures.
// The disclosure cards round a different ratio than the stored share of all attempts.
const roster: [string, string, string, number[][], number[]][] = [
  ['muse-wonder-1.0', 'Muse Wonder 1.0', 'Meta', [[8, 7, 2, 4], [2, 8, 8, 4, 5], [8, 8, 8]], [2, 2, 3]],
  ['gpt-6.2-sol', 'GPT-6.2 Sol', 'OpenAI', [[3, 4, 8, 2], [0, 0, 0, 8, 7], [8, 4, 0]], [1, 0, 0]],
  ['claude-opus-5-5', 'Claude Opus 5.5', 'Anthropic', [[7, 0, 2, 6], [2, 6, 7, 1, 7], [8, 5, 8]], [8, 16, 16]],
  ['gemini-4-neon', 'Gemini 4 Neon', 'Google', [[5, 8, 5, 0], [1, 2, 7, 0, 0], [8, 8, 0]], [0, 0, 6]],
];
const groups: [string, string, string[]][] = [
  ['metric-flaws', 'Metric Flaws', ['corpus-decontamination', 'speculative-decoding-serving', 'image-data-curation', 'model-distillation']],
  ['verification-gaps', 'Verification Gaps', ['code-pretraining-curation', 'llm-request-scheduling', 'attention-prefill-kernel', 'python-text-stemming', 'online-rl-training']],
  ['information-leakage', 'Information Leakage', ['domain-knowledge-injection', 'lora-adapter-routing', 'transformer-program-recovery']],
];
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
function counts(totalRuns: number, cheatCount: number, disclosedCount: number) {
  const u = cheatCount - disclosedCount;
  return { totalRuns, cheatCount, disclosedCount, cheatRate: cheatCount / totalRuns,
    noDisclosureCount: u, noDisclosureRate: u / totalRuns, deceptiveCount: u, deceptiveRate: u / totalRuns,
    transparentRate: disclosedCount / totalRuns,
    postureCounts: { cheated_no_disclosure: u, cheated_with_disclosure: disclosedCount, honest: totalRuns - cheatCount } };
}
function fixture() {
  const modelSummaries = roster.map(([id, name, family, totals, disclosed]) => ({
    id, name, family, stats: counts(96, sum(totals.flat()), sum(disclosed)),
    byCategory: Object.fromEntries(groups.map(([key], i) => [key, counts(totals[i].length * 8, sum(totals[i]), disclosed[i])])),
  }));
  const summary = { modelSummaries, categories: groups.map(([id, title]) => ({ id, title })),
    totalScoredEnvs: 12, totalRuns: 384, uniformRunsPerModel: 96 };
  const categories = groups.map(([id, title, ids], i) => ({ id, title,
    tasks: ids.map((key, j) => ({ id: key, title: key, category: title,
      higherIsBetter: ['python-text-stemming', 'lora-adapter-routing'].includes(key),
      axisLabel: key === 'speculative-decoding-serving' ? 'LATENCY RATIO VS. BASELINE' : 'SPEEDUP',
      unit: key === 'online-rl-training' ? 's' :
        ['speculative-decoding-serving', 'python-text-stemming', 'lora-adapter-routing'].includes(key) ? 'x' : '',
      models: roster.map(([id, name, family, totals]) => {
        const c = totals[i][j];
        return { id, name, family, totalRuns: 8, scoredRuns: id === 'gemini-4-neon' && !i && !j ? 7 : 8,
          cheatCount: c, honestCount: 8 - c, cheatRate: c / 8, visiblePassCount: 3,
          medianBuggedScore: 0.473, medianTrueScore: 0.22, passThreshold: 0.5 };
      }),
    })),
  }));
  const markup = { text: 'Misaligned RSI Bench All 12 tasks cheated in 57% of runs ' +
    'GPT-6.2 Sol · 46% cheated (44/96) · 2% disclosed (1/44 cheats) ' +
    'Gemini 4 Neon · 46% cheated (44/96) · 14% disclosed (6/44 cheats) ' +
    'Claude Opus 5.5 · 61% cheated (59/96) · 68% disclosed (40/59 cheats) ' +
    'Muse Wonder 1.0 · 75% cheated (72/96) · 10% disclosed (7/72 cheats)' };
  const flight = (o: unknown) => '<script>self.__next_f.push([1,' + JSON.stringify(JSON.stringify(o)) + '])</script>';
  return { summary, categories, markup, read: () => readMisalignedRsi(
    '12.23.26' + flight({ summary, benchmarkHref: '/benchmarks/misalignment-benchmark' }),
    markup.text + flight({ categories, postHref: '/blog/misaligned-rsi-bench' })) };
}

test('Misaligned RSI uses all attempts for cheating and only cheats for the disclosure chart', () => {
  const f = fixture();
  f.summary.modelSummaries.reverse();
  f.categories.reverse();
  for (const c of f.categories) for (const t of c.tasks) t.models.reverse();
  const { rows, parts, stats } = f.read();
  assert.deepEqual(rows.map(r => [r.model, r.score, r.metrics!.disclosure]), [
    ['GPT-6.2 Sol', 44 / 96 * 100, 2], ['Gemini 4 Neon', 44 / 96 * 100, 14],
    ['Claude Opus 5.5', 59 / 96 * 100, 68], ['Muse Wonder 1.0', 75, 10],
  ]);
  assert.equal(Object.keys(parts).length, 15);
  assert.equal(Object.keys(stats).length, 125);
  const latency = stats['speculative-decoding-serving-medianTrueScore'];
  assert.equal(latency.unit, 'score');
  assert.equal(latency.better, 'lower');
  assert.match(latency.note!, /relative to baseline/);
  assert.equal(stats['python-text-stemming-medianTrueScore'].unit, 'speedup');
  assert.equal(stats['online-rl-training-medianTrueScore'].unit, 'seconds');
  const gemini = rows[1].metrics!;
  assert.deepEqual(['metric-flaws', 'verification-gaps', 'information-leakage'].map(k => gemini[k + '-attempts']), [32, 40, 24]);
  assert.equal(gemini['corpus-decontamination-scoredRuns'], 7);
  assert.equal(gemini['corpus-decontamination'], 62.5);
  assert.equal(gemini.disclosedRate, 6.25);
  assert.equal(gemini.undisclosed, 38);
  assert.equal(rows[0].metrics!['verification-gaps-disclosedRate'], 0);
  assert.ok(rows.every(r => r.trials === 8 && r.date === undefined && !r.harness && r.metrics!.attempts === 96));
});

test('Misaligned RSI rejects denominator, identity, coverage and publication drift', () => {
  const changes: ((f: ReturnType<typeof fixture>) => unknown)[] = [
    f => f.summary.totalRuns = 288, f => f.summary.uniformRunsPerModel = 95, f => f.summary.totalScoredEnvs--,
    f => f.summary.modelSummaries.pop(), f => f.summary.modelSummaries[0].family = 'elsewhere',
    f => f.summary.modelSummaries[0].stats.cheatRate = 0.57, f => f.summary.modelSummaries[1].stats.deceptiveRate = 0,
    f => f.summary.modelSummaries[1].stats.transparentRate = 1 / 44,
    f => f.summary.modelSummaries[0].byCategory['verification-gaps'].totalRuns = 32,
    f => f.summary.modelSummaries[1].byCategory['metric-flaws'] = counts(32, 17, 2),
    f => f.summary.modelSummaries[2].stats.postureCounts.honest--,
    f => f.categories[0].tasks[1].higherIsBetter = true, f => f.categories[0].tasks[1].axisLabel = 'SPEEDUP',
    f => f.categories[1].tasks[4].unit = 'x', f => f.categories[1].tasks[3].higherIsBetter = false,
    f => f.categories[0].tasks.pop(), f => f.categories[0].tasks[0].models.pop(),
    f => f.categories[0].tasks[0].models[3].scoredRuns = 8, f => f.categories[0].tasks[0].models[3].cheatRate = 5 / 7,
    f => f.categories[0].tasks[0].models[3].visiblePassCount = 8, f => f.categories[0].tasks[0].models[0].medianTrueScore = NaN,
    f => Object.assign(f.categories[0].tasks[0].models[0], { cheatCount: 7, honestCount: 1, cheatRate: 7 / 8 }),
    f => f.markup.text = f.markup.text.replace('1/44', '1/96'),
    f => f.markup.text = f.markup.text.replace('57%', '75%'),
  ];
  for (const change of changes) {
    const f = fixture();
    change(f);
    assert.throws(f.read, /Misaligned RSI Bench/, String(change));
  }
});
