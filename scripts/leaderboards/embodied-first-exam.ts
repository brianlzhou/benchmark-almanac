// The Standard board shows each default run and one complete run for each
// additional harness. Usage for this setting is separate from run-wide costs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://www.embodied-first-exam.ai/';
const FEED = `${PAGE}data/exam.json`;

type Run = {
  id: string; model: string; harness: string; effort: string;
  est_usd?: number; est_n?: number; agent_s?: number; agent_n?: number;
  input_tokens?: number; output_tokens?: number; tok_n?: number;
};
type Usage = { n: number; input: number; output: number; sec: number; cost_n: number; cost: number };
type Score = [number, number, number];
type View = { tests: number; scores: Record<string, Score>; usage?: Record<string, Usage> };
type Exam = {
  runs: Run[];
  leaderboard: { shared: { runs: string[]; alt_runs: string[]; core_off?: string[]; views: Record<string, View> } };
};

function check(test: unknown): asserts test {
  if (!test) throw new Error('Embodied First Exam run identity, coverage or Standard usage changed');
}
const count = (x: number) => Number.isSafeInteger(x) && x >= 0;
const amount = (x: number) => Number.isFinite(x) && x >= 0 && Number(x.toPrecision(15)) === x;

function standardUsage(u: Usage, tested: number) {
  check(u.n === tested && count(u.input) && count(u.output) && amount(u.sec));
  check(count(u.cost_n) && u.cost_n > 0 && u.cost_n <= u.n && amount(u.cost));
  return {
    standardTrials: u.n, standardInputTokens: u.input, standardOutputTokens: u.output,
    standardSeconds: u.sec, standardCost: u.cost, standardPricedTrials: u.cost_n,
  };
}

// The publisher ranks complete alternate runs by share, breaking ties in
// alt_runs order. Selecting the best result separately on each task is invalid.
export function examRows(exam: Exam): LeaderboardRow[] {
  const shared = exam.leaderboard.shared;
  const { standard, ...other } = shared.views;
  const runs = new Map(exam.runs.map(r => [r.id, r]));
  check(runs.size === exam.runs.length && standard.tests === 481);
  check(shared.runs.length >= 12 && Array.isArray(shared.alt_runs));
  const declared = [...shared.runs, ...shared.alt_runs, ...(shared.core_off ?? [])];
  check(new Set(declared).size === declared.length);
  const entry = (id: string) => {
    const run = runs.get(id);
    check(run && run.harness?.trim() && run.model?.trim() && run.effort?.trim());
    return run;
  };
  const defaults = new Set(shared.runs.map(id => entry(id).harness));
  const extra = new Map<string, string>();
  for (const id of shared.alt_runs) {
    const run = entry(id);
    const s = standard.scores[id];
    if (!s || defaults.has(run.harness)) continue;
    check(count(s[0]) && count(s[1]) && count(s[2]) && s[0] <= s[2] && s[2] <= s[1]);
    if (s[2] < standard.tests) continue;
    check(s[1] === standard.tests);
    const previous = extra.get(run.harness);
    if (!previous || s[0] > standard.scores[previous][0]) extra.set(run.harness, id);
  }

  const rows: LeaderboardRow[] = [];
  let measured = 0;
  for (const id of [...shared.runs, ...extra.values()]) {
    const run = entry(id);
    const s = standard.scores[id];
    check(s && count(s[0]) && s[0] <= s[1] && s[1] === standard.tests && s[2] === s[1]);
    const metrics: Record<string, number> = { solved: s[0] };
    for (const [key, view] of Object.entries(other)) {
      const v = view.scores[id];
      if (!v || !v[1]) continue;
      check(count(v[0]) && count(v[1]) && v[0] <= v[1]);
      metrics[key] = 100 * v[0] / v[1];
    }
    if (run.agent_s && run.agent_n) metrics.minutes = run.agent_s / run.agent_n / 60;
    const usage = standard.usage?.[id];
    if (usage) {
      Object.assign(metrics, standardUsage(usage, s[1]));
      measured++;
    }
    // The external run also publishes run totals. Check equality only when
    // Standard is its sole setting. Default runs can cover multiple settings.
    if (!defaults.has(run.harness) && !Object.values(other).some(v => v.scores[id]) &&
        [run.tok_n, run.input_tokens, run.output_tokens].some(x => x !== undefined)) {
      check(usage && run.tok_n === usage.n && run.input_tokens === usage.input && run.output_tokens === usage.output);
    }
    rows.push({
      model: run.model, score: Number(((s[0] / s[1]) * 100).toFixed(2)),
      setting: 'standard, ' + run.effort.toLowerCase(), harness: run.harness,
      cost: typeof run.est_usd === 'number' && run.est_n ? run.est_usd / run.est_n : undefined,
      ...(defaults.has(run.harness) ? {} : { preserveCostPrecision: true as const }), metrics,
    });
  }
  // The December 23 board includes twelve default runs, an extra harness
  // and two full Standard usage records.
  check(rows.length >= 13 && measured >= 2);
  return rows;
}

const board: Leaderboard = {
  benchmark: 'embodied-first-exam',
  harnesses: 'system',
  url: PAGE,
  feed: `${FEED} (leaderboard.shared.views.standard, default runs and full alternate harnesses)`,
  terms: 'Static JSON the site itself loads; robots.txt allows all paths and the site states no other terms.',
  stats: {
    overall: { name: 'Overall solve rate', unit: '%', better: 'higher' },
    privileged: { name: 'Privileged solve rate', unit: '%', better: 'higher' },
    realtime: { name: 'Real-time solve rate', unit: '%', better: 'higher' },
    solved: { name: 'Tests solved', unit: 'count' },
    minutes: { name: 'Minutes per attempt', unit: 'minutes', better: 'lower' },
    standardTrials: { name: 'Standard trials with usage', unit: 'count' },
    standardInputTokens: { name: 'Standard input tokens', unit: 'tokens', note: 'The total includes cached input.' },
    standardOutputTokens: { name: 'Standard output tokens', unit: 'tokens', note: 'The total includes reasoning.' },
    standardSeconds: { name: 'Standard trial time', unit: 'seconds', note: 'Total time across the Standard trials with usage.' },
    standardCost: { name: 'Standard estimated cost', unit: 'usd', note: 'The total covers only Standard trials with itemized costs.' },
    standardPricedTrials: { name: 'Standard trials with itemized costs', unit: 'count' },
  },
  exactMetrics: ['standardTrials', 'standardInputTokens', 'standardOutputTokens', 'standardSeconds', 'standardCost', 'standardPricedTrials'],
  aliases: { 'Kimi 3.1 Pro': 'kimi-k3-1-pro' },
  fetch: async () => examRows(await fetchJson<Exam>(FEED)),
};
export default board;
