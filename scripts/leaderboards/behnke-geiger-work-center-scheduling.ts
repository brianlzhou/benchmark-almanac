// Albrecht et al., 2_fjsp_behnke/generalization/README.md lines 5–16 and 29–39. Mean deviation from FJSPLib UB (60) for agent tabu and CP-SAT. The 1,200-second runs use only 32 open instances.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const instances = 'https://raw.githubusercontent.com/andrealbrechtl/agent-heuristics-jobshop-supplement/f0a84fe5eaea6a27357d4c413298cf57bf278818/2_fjsp_behnke/generalization/results.json';
const parts = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [
  'behnke' + (i + 1), { name: 'Behnke ' + (i + 1), group: 'Makespan', unit: 'score', better: 'lower' as const },
]));

// Bounds and tabu_ttb describe the publisher's individual 120-second runs.
const instanceStats = Object.fromEntries(Object.keys(parts).flatMap(key => {
  const label = 'Behnke ' + key.slice('behnke'.length);
  return [
    [key + 'SolverBound', { name: label + ' solver bound', unit: 'score',
      note: 'The result file reports this solver bound separately from the makespan.' }],
    [key + 'TabuTtb', { name: label + ' tabu_ttb',
      note: 'The first tabu result file gives this value without a unit.' }],
  ];
}));

const feed = 'https://raw.githubusercontent.com/andrealbrechtl/agent-heuristics-jobshop-supplement/HEAD/2_fjsp_behnke/generalization/README.md';

export default {
  benchmark: 'behnke-geiger-work-center-scheduling',
  url: 'https://github.com/andrealbrechtl/agent-heuristics-jobshop-supplement/tree/main/2_fjsp_behnke/generalization',
  feed,
  host: 'Albrecht and colleagues',
  static: 'paper',
  terms: 'The authors publish their summary, verification script and per-instance results in their public job shop supplement.',
  headline: 'The score is mean percentage deviation from the published FJSPLib upper bounds on all 60 Behnke and Geiger instances. Each solver ran for 120 seconds per instance.',
  parts,
  stats: {
    ...instanceStats,
    timeLimitSeconds: { name: 'Time limit per instance', unit: 'seconds' },
    solverSeed: { name: 'Solver seed', unit: 'count', note: 'Seed in the commercial solver results.' },
    improved: { name: 'Open cases below the upper bound', unit: 'count', better: 'higher' },
    tied: { name: 'Open cases at the upper bound', unit: 'count', better: 'higher' },
    optimum: { name: 'Closed cases at the optimum', unit: 'count', better: 'higher' },
    wins: { name: 'Wins in the tabu and CP-SAT comparison', unit: 'count', better: 'higher' },
    draws: { name: 'Ties in the tabu and CP-SAT comparison', unit: 'count' },
    losses: { name: 'Losses in the tabu and CP-SAT comparison', unit: 'count', better: 'lower' },
    rerun: { name: 'Mean deviation in the equal-core rerun', unit: '%', better: 'lower' },
    rerunWins: { name: 'Wins in the equal-core tabu and CP Optimizer comparison', unit: 'count', better: 'higher' },
    rerunDraws: { name: 'Ties in the equal-core tabu and CP Optimizer comparison', unit: 'count' },
    rerunLosses: { name: 'Losses in the equal-core tabu and CP Optimizer comparison', unit: 'count', better: 'lower' },
    rerunBelow: { name: 'Open cases below the upper bound with equal cores', unit: 'count', better: 'higher' },
    rerunAt: { name: 'Open cases at the upper bound with equal cores', unit: 'count', better: 'higher' },
    versusFirstWins: { name: 'Rerun improvements over the first tabu run', unit: 'count', better: 'higher' },
    versusFirstTies: { name: 'Rerun ties with the first tabu run', unit: 'count' },
    versusFirstLosses: { name: 'Rerun losses to the first tabu run', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const root = feed.slice(0, feed.indexOf('2_fjsp_behnke/'));
    const readme = await fetchText(feed);
    const table = reviewedTable(markdownTables(readme), 'b6e26b3ff3d91097f4ea');
    const supplementary = await fetchText(feed.replace('README.md', 'rerun_same_cores/README.md'));
    const rerun = reviewedTable(markdownTables(supplementary), 'b1f37d3eee8f30bbe238');
    const relative = supplementary.replace(/\s+/g, ' ').match(
      /against the first runs of the tabu, the re-run was better on (\d+), equal on (\d+) and worse on (\d+) instances at 120 s/,
    );
    if (!relative || relative.slice(1).map(numberIn).reduce((a, b) => a + b) !== 60) throw new Error('Missing tabu rerun comparison');
    const percent = (s: string) => numberIn(s.replace(/^\+/, '').trim());
    if (table[0].slice(1).join('|') !== 'Agent tabu|CP-SAT') throw new Error('Changed Behnke methods');
    const budget = readme.match(/one run per instance and method, (\d+) s, 8 threads/);
    if (!budget || +budget[1] !== 120) throw new Error('Changed Behnke time limit');
    const scores = table[4].slice(1).map(percent);
    const check = await fetchText(root + 'verify_all.py');
    // Read the authors' published expected values. Never run their script.
    const comparisons = [...check.matchAll(/for blk, want in \(\("behnke_120s", ([\d.]+)\), \("behnke_1200s", [\d.]+\)\):\s+rs = \[r for r in (runs|hruns) if r\["block"\] == blk\]/g)];
    if (comparisons.length !== 2 || comparisons[0][2] !== 'runs' || comparisons[1][2] !== 'hruns' ||
        !check.includes('CP Optimizer 22.2 baseline') || !check.includes('Hexaly 15.0 baseline') ||
        !readme.includes('OR-Tools 9.15') || !readme.includes('120 s, 8 threads')) {
      throw new Error('Behnke baseline definitions changed');
    }
    scores.push(...comparisons.map(m => numberIn(m[1])));
    if (percent(rerun[1][2]) !== scores[2]) throw new Error('Inconsistent CP Optimizer baseline');
    const data: { instance: string, ub: number, tabu: number, cpsat: number, tabu_ttb: number, cpsat_bound: number }[] = JSON.parse(await fetchText(instances));
    const names = new Set(Object.keys(parts));
    if (data.length !== 60 || new Set(data.map(x => x.instance)).size !== 60 ||
        data.some(x => !names.has(x.instance) || !(x.ub > 0))) throw new Error('Incomplete Behnke set');
    async function commercial(method: 'cpo' | 'hexaly') {
      const rows: { block: string, instance: string, time_limit_s: number, seed: number, bound: number, workers?: number, threads?: number, makespan: number }[] =
        JSON.parse(await fetchText(root + '4_commercial_baselines/' + method + '/results.json'));
      const runs = rows.filter(r => r.block === 'behnke_120s');
      if (runs.length !== 60 || runs.some(r => r.time_limit_s !== 120 || (r.workers ?? r.threads) !== 8)) {
        throw new Error('Incorrect Behnke budget');
      }
      if (new Set(runs.map(r => r.instance)).size !== names.size ||
          runs.some(r => !names.has(r.instance) || !Number.isSafeInteger(r.seed) || r.seed !== runs[0].seed ||
            !Number.isFinite(r.bound) || r.bound > r.makespan)) throw new Error('Changed Behnke commercial run metadata');
      return {
        timeLimitSeconds: runs[0].time_limit_s, solverSeed: runs[0].seed,
        ...Object.fromEntries(runs.flatMap(r => [[r.instance, r.makespan], [r.instance + 'SolverBound', r.bound]])),
      };
    }
    const makespans = [
      Object.fromEntries(data.map(r => [r.instance, r.tabu])),
      Object.fromEntries(data.map(r => [r.instance, r.cpsat])),
      await commercial('cpo'), await commercial('hexaly'),
    ];
    const models = ['Agent tabu (reusable solver)', 'OR-Tools CP-SAT 9.15', 'CP Optimizer 22.2', 'Hexaly 15.0'];
    return checked(models.map((model, i) => {
      const metrics: Record<string, number> = makespans[i];
      if (i < 2) {
        metrics.timeLimitSeconds = +budget[1];
        for (const r of data) {
          if (!Number.isFinite(r.tabu_ttb) || r.tabu_ttb < 0 ||
              !Number.isFinite(r.cpsat_bound) || r.cpsat_bound > r.cpsat) throw new Error('Invalid Behnke supplemental result');
          if (i === 0) metrics[r.instance + 'TabuTtb'] = r.tabu_ttb;
          else metrics[r.instance + 'SolverBound'] = r.cpsat_bound;
        }
      }
      // Reproduce the published cross-check only. Never substitute it for a missing result.
      const deviation = data.reduce((sum, x) => sum + 100 * (metrics[x.instance] / x.ub - 1), 0) / data.length;
      if (Number(deviation.toFixed(2)) !== scores[i]) throw new Error('Behnke schedule mismatch for ' + model);
      if (i < 2) {
        metrics.improved = numberIn(table[1][i + 1].split(' ')[0]);
        metrics.tied = numberIn(table[2][i + 1].split(' ')[0]);
        metrics.optimum = numberIn(table[3][i + 1]);
        [metrics.wins, metrics.draws, metrics.losses] = table[5][i + 1].split('/').map(numberIn);
      }
      if (i === 0 || i === 2) {
        const column = i === 0 ? 1 : 2;
        [metrics.rerunWins, metrics.rerunDraws, metrics.rerunLosses] = rerun[2][column].split('/').map(numberIn);
        const [below, at] = rerun[3][column].split('/');
        metrics.rerunBelow = numberIn(below);
        if (at.trim() !== '–') metrics.rerunAt = numberIn(at);
      }
      if (i === 0) {
        metrics.rerun = percent(rerun[1][1]);
        [metrics.versusFirstWins, metrics.versusFirstTies, metrics.versusFirstLosses] = relative.slice(1).map(numberIn);
      }
      const parallel = [3, 3, 2, 1][i];
      return { model, score: scores[i], metrics, trials: 1,
        setting: '120 seconds, 8 threads, ' + parallel + (parallel === 1 ? ' job at a time' : ' parallel jobs') };
    }), 4);
  },
} satisfies Leaderboard;
