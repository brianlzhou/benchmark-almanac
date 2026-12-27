import type { LeaderboardRow } from '../../leaderboards/types.ts';

// The manifest's model names sometimes include reasoning effort. Keep the exact
// source names and effort together so a new configuration cannot inherit a row.
const configurations = [
  { name: 'GPT-6.3 Astra', id: 'gpt-6-3-astra', model: 'gpt-6.3-astra', setting: 'xhigh' },
  { name: 'Gemini 4 Neon', id: 'gemini-4-neon', model: 'gemini-4-neon-xhigh', setting: 'xhigh' },
  { name: 'Claude Opus 5.5', id: 'claude-opus-5-5', model: 'claude-opus-5-5', setting: 'high' },
  { name: 'Grok 4.7', id: 'grok-4-7', model: 'grok-4.7', setting: 'xhigh' },
];
export const aliases = Object.fromEntries(configurations.map(c => [c.name, c.id]));

function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('Consumer Litigation Bench: review ' + why);
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function percentage(value: string): number {
  check(/^(?:0|[1-9]\d?|100)(?:\.\d+)?%$/.test(value), 'percentage');
  const n = Number(value.slice(0, -1));
  check(n <= 100, 'percentage range');
  return n;
}

function cells(line: string): string[] {
  check(line.startsWith('|') && line.endsWith('|'), 'results table');
  return line.slice(1, -1).split('|').map(s => s.trim().replace(/^\*\*(.+)\*\*$/, '$1').replace(/\x60/g, ''));
}

const header = ['Model', 'Stage-1 Pass@1', 'Strict Pass@1', 'Mean Field', 'Pinpoint Grounding',
  'Stage-2 Mean Rubric', 'Stage-2 Rubric Pass (>=80%)', 'Composite Score', 'Replay Mismatches'];

// Only the public aggregate table belongs to this edition. Older reports use
// different worlds and multiple attempts. Keep those as separate study tables.
export function publicResults(summary: unknown, readme: string): LeaderboardRow[] {
  check(record(summary) && summary.edition_id === 'blobfish-clb-harbor-v3.1.2' &&
    summary.world_version === '5.0.0' && summary.schema_version === '2.0.0' &&
    summary.harbor_format === '1.0' && summary.distribution === 'PUBLIC_50', 'edition');
  const n = 50;
  const total = n * configurations.length;
  check(summary.tasks_count === n && summary.private_vault_tasks_count === 950 &&
    summary.total_estate_tasks_count === 1000 && summary.total_rollouts_exported === total &&
    summary.replay_verified === true && summary.replay_mismatches === 0, 'coverage or replay status');
  const runs = summary.harnesses;
  check(Array.isArray(runs) && runs.length === configurations.length && runs.every(record), 'manifest rows');

  const sections = readme.replace(/\r\n/g, '\n').split(/^## /m)
    .filter(s => s.startsWith('4. Results & failure audit (50 Public Tasks · World v5.0.0 · Grader v3.1.2)\n'));
  check(sections.length === 1, 'results edition');
  const section = sections[0].split(/^### /m)[0];
  const clean = section.replace(/\x60/g, '');
  check(clean.includes(total + ' / ' + total + ' judged') && clean.includes('Harbor DatedWorld v5.0.0') &&
    clean.includes('0.45 × Field + 0.15 × Grounding + 0.40 × Rubric'), 'rubric or composite definition');
  const lines = section.split('\n').map(s => s.trim()).filter(s => s.startsWith('|')).map(cells);
  check(lines.length === configurations.length + 2 && lines.every(c => c.length === header.length) &&
    header.every((h, i) => lines[0][i] === h) && lines[1].every(s => /^:?-{3,}:?$/.test(s)), 'result columns or row count');

  const seen = new Set<string>();
  let passed = 0;
  const rows = lines.slice(2).map(([label, stage, strict, field, grounding, rubric, threshold, composite, replay]) => {
    const config = configurations.find(c => label === c.name + (c.setting === 'high' ? ' (High)' : ' (XHigh)'));
    check(config && !seen.has(label), 'model or effort');
    seen.add(label);
    const run = runs.find(r => r.model === config.model);
    check(run && run.harness === config.name.toLowerCase().replaceAll(' ', '-') + '-' + config.setting &&
      run.reasoning_effort === config.setting, 'model identity');
    check(run.tasks_covered === n && run.counted_runs === n && run.total_attempts === n &&
      run.excluded_errors === 0 && run.replay_measured === n && run.replay_mismatches === 0 &&
      replay === '0 / ' + n, 'incomplete runs or mismatched replays');
    const score = percentage(stage);
    check(typeof run.passes === 'number' && Number.isInteger(run.passes) && run.passes * 100 === score * n &&
      run.pass_rate === run.passes / n && run.leaf_passes === run.passes &&
      run.leaf_pass_rate === run.pass_rate, 'manifest and results disagree');
    passed += run.passes;
    const metrics = {
      strict: percentage(strict), fields: percentage(field), grounding: percentage(grounding),
      rubric: percentage(rubric), threshold: percentage(threshold), publishedComposite: percentage(composite),
      passes: run.passes, tasks: n, replays: run.replay_measured, mismatches: run.replay_mismatches,
    };
    check(metrics.strict <= score && [metrics.strict, metrics.threshold].every(p => Number.isInteger(p * n / 100)),
      'pass rate denominator');
    return { model: config.name, score, setting: config.setting, harness: 'Harbor', trials: run.counted_runs, metrics };
  });
  check(clean.match(/\b(\d+) Stage-1 passes\b/)?.[1] === String(passed), 'total passes');
  return rows;
}
