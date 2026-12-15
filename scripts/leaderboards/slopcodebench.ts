// Each entry in the board's data prop is one run. Several runs share a model,
// effort, harness and version. Their metrics and published ranks distinguish them.
// The visible table is a filtered, rounded view of those same runs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter, nextFlight, num, tables, text } from '../lib/html.ts';

const URL = 'https://www.scbench.ai/leaderboard';

interface Run {
  model: string;
  thinking: string;
  agent: string;
  agentVersion: string;
  rank: number;
  pct_checkpoints_iso_solved: number;
  pct_checkpoints_solved: number;
  pct_checkpoints_core_solved: number;
  pct_problems_solved: number;
  cost_per_checkpoint: number;
  erosion_mean: number;
  verbosity_mean: number;
  violation_pct_mean: number;
  clone_pct_mean: number;
}

function valid(value: unknown, message: string): asserts value {
  if (!value) throw new Error('SlopCodeBench: ' + message);
}

const board: Leaderboard = {
  benchmark: 'slopcodebench',
  url: URL,
  feed: URL + ' (published runs, Iso Solve)',
  terms: 'Server-rendered public page; scbench.ai serves no robots.txt (the path returns a 404 page) and publishes no terms.',
  harnesses: 'system',
  stats: {
    rank: { name: 'Run rank', unit: 'count', better: 'lower' },
    strictSolve: { name: 'Strict solve rate', unit: '%', better: 'higher' },
    coreSolve: { name: 'Core solve rate', unit: '%', better: 'higher' },
    problemsSolved: { name: 'Problems solved', unit: '%', better: 'higher' },
    erosion: { name: 'Code erosion', unit: 'score', better: 'lower', note: 'Fraction of complexity mass in high-complexity functions.' },
    verbosity: { name: 'Code verbosity', unit: 'score', better: 'lower', note: 'Union of flagged and clone lines divided by lines of code.' },
    astGrep: { name: 'AST-Grep flags', unit: 'score', note: 'Unscaled mean from the board’s AST-Grep column.' },
    cloned: { name: 'Cloned lines', unit: 'score', note: 'Unscaled mean from the board’s cloned lines column.' },
  },
  exactMetrics: ['strictSolve', 'coreSolve', 'problemsSolved', 'erosion', 'verbosity', 'astGrep', 'cloned'],
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const table = tables(html).find(t => t[0]?.some(c => /^Iso Solve/.test(c.text)));
    const count = /Showing\s+(\d+)\s+of\s+(\d+)\s+runs/i.exec(text(html));
    const runs = jsonAfter<Run[]>(nextFlight(html), '"data":');
    valid(table && count && Array.isArray(runs) && runs.length && runs.length === Number(count[2]) &&
      table.length === Number(count[1]) + 1 && table.length > 1, 'incomplete table or run list');
    const head = table[0].map(c => c.text.replace(/\s*[▲▼]$/, ''));
    const columns = ['Model', 'Harness', 'Version', 'Strict Solve', 'Iso Solve', '$/CKPT', 'Erosion', 'Verbosity'].map(k => head.indexOf(k));
    valid(columns.every(i => i >= 0), 'score columns changed');
    const ranks = new Set<number>();
    const seen = new Set<string>();
    const rows = runs.map(r => {
      valid([r.model, r.agent, r.agentVersion, r.thinking].every(x => typeof x === 'string' && x.trim()), 'incomplete identity');
      valid(Number.isInteger(r.rank) && r.rank > 0 && r.rank <= runs.length && !ranks.has(r.rank), 'invalid or duplicate rank');
      ranks.add(r.rank);
      const rates = [r.pct_checkpoints_solved, r.pct_checkpoints_iso_solved, r.pct_checkpoints_core_solved, r.pct_problems_solved];
      valid(rates.every(x => Number.isFinite(x) && x >= 0 && x <= 100), 'invalid solve rate');
      valid([r.cost_per_checkpoint, r.violation_pct_mean, r.clone_pct_mean, r.erosion_mean, r.verbosity_mean]
        .every(x => Number.isFinite(x) && x >= 0) && r.erosion_mean <= 1 && r.verbosity_mean <= 1, 'invalid cost or quality measure');
      const identity = JSON.stringify([r.model, r.thinking, r.agent, r.agentVersion, ...rates,
        r.cost_per_checkpoint, r.erosion_mean, r.verbosity_mean, r.violation_pct_mean, r.clone_pct_mean]);
      valid(!seen.has(identity), 'duplicate run');
      seen.add(identity);
      return {
        model: r.model,
        harness: r.agent,
        setting: r.thinking.toLowerCase() + ', agent ' + r.agentVersion,
        score: r.pct_checkpoints_iso_solved,
        cost: r.cost_per_checkpoint,
        metrics: {
          rank: r.rank, strictSolve: r.pct_checkpoints_solved, coreSolve: r.pct_checkpoints_core_solved,
          problemsSolved: r.pct_problems_solved, erosion: r.erosion_mean, verbosity: r.verbosity_mean,
          astGrep: r.violation_pct_mean, cloned: r.clone_pct_mean,
        },
      };
    });
    // A row may repeat the same headline as another run. Check every displayed
    // number and consume exactly one data record per visible row.
    const unused = new Set(runs);
    for (const cells of table.slice(1)) {
      const [label, agent, version, ...values] = columns.map(i => cells[i]?.text);
      const match = [...unused].find(r => {
        const name = r.thinking.toLowerCase() === 'none' ? r.model : r.model + ' (' + r.thinking + ')';
        if (name !== label || agent !== r.agent || version !== r.agentVersion) return false;
        return [r.pct_checkpoints_solved, r.pct_checkpoints_iso_solved, r.cost_per_checkpoint, r.erosion_mean, r.verbosity_mean]
          .every((v, i) => Math.abs(v - (num(values[i]) ?? NaN)) <= (i < 3 ? 0.005001 : 0.000501));
      });
      valid(match, 'run list disagrees with the table');
      unused.delete(match);
    }
    return rows;
  },
};
export default board;
