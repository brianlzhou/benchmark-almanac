// LabOpsBench (Valen Labs): 28 tasks evaluating AI agents operating a simulated automated wet-lab workcell across
// three task families (take over a halted run, run a full shift, submit a controller for held-out shifts). The site's
// data/data.js assigns one JSON object to window.LOB_DATA with precomputed per-scope bootstrap stats (all, task
// families a/b/c, and clean-all excluding provider safety-filter blocks), plus median run minutes, cost per attempt,
// mean output tokens, and refusal/block counts. Only complete runs are ranked. The JSON is parsed, never executed.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const SITE = 'https://valenlabs.com/labopsbench';
const FEED = `${SITE}/data/data.js`;

interface ScopeStat {
  mean: number;
  lo: number;
  hi: number;
  tasks: number;
  n: number;
}
interface RunEntry {
  key: string;
  label: string;
  harness?: string;
  reasoning?: string;
  status?: string;
  refused?: number;
  blocked?: number;
  costPerRun?: number | null;
  minutesMedian?: number | null;
  outTokMean?: number | null;
  stats: Record<string, ScopeStat>;
}
interface Data {
  site?: { attemptsPerTask?: number };
  runs: RunEntry[];
}

const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;
const num = (x: number | null | undefined): x is number => typeof x === 'number' && Number.isFinite(x);

const board: Leaderboard = {
  benchmark: 'labopsbench',
  harnesses: 'system',
  url: SITE,
  feed: `${FEED} (window.LOB_DATA)`,
  terms: 'The site states no terms of use and has no robots.txt. Its leaderboard reads window.LOB_DATA from data/data.js.',
  parts: {
    takeover: 'Take over a halted run',
    fullShift: 'Run a full shift',
    controller: 'Submit a controller',
    cleanAll: 'Without filter blocks',
  },
  stats: {
    minutes: { name: 'Median run minutes', unit: 'minutes', better: 'lower' },
    blocked: { name: 'Filter-blocked attempts', unit: 'count', better: 'lower' },
    refused: { name: 'Refused attempts', unit: 'count', better: 'lower' },
  },
  chart: {
    title: 'Score against time',
    x: { key: 'minutes', label: 'Median run minutes', unit: 'minutes', better: 'lower' },
    y: { key: 'score', label: 'Mean score', better: 'higher' },
    note: 'The board plots each agent’s mean score across all 28 tasks against its median minutes per attempt.',
  },
  async fetch() {
    const js = await fetchText(FEED);
    const start = js.indexOf('{', js.indexOf('window.LOB_DATA'));
    if (start < 0) throw new Error('LabOpsBench data.js missing window.LOB_DATA');
    const d = JSON.parse(js.slice(start, js.lastIndexOf('}') + 1)) as Data;
    const trials = d.site?.attemptsPerTask ?? 3;
    const out: LeaderboardRow[] = [];
    for (const r of d.runs) {
      if (r.status && r.status !== 'complete') continue;
      const all = r.stats?.all;
      if (!all || !num(all.mean)) continue;
      const metrics: Record<string, number> = {};
      if (num(r.stats.a?.mean)) metrics.takeover = round(r.stats.a.mean * 100, 1);
      if (num(r.stats.b?.mean)) metrics.fullShift = round(r.stats.b.mean * 100, 1);
      if (num(r.stats.c?.mean)) metrics.controller = round(r.stats.c.mean * 100, 1);
      if (num(r.stats['clean-all']?.mean)) metrics.cleanAll = round(r.stats['clean-all'].mean * 100, 1);
      if (num(r.minutesMedian)) metrics.minutes = round(r.minutesMedian, 1);
      if (num(r.blocked)) metrics.blocked = r.blocked;
      if (num(r.refused)) metrics.refused = r.refused;
      out.push({
        model: r.label,
        harness: r.harness || undefined,
        setting: r.reasoning ? `${r.reasoning} effort` : undefined,
        trials,
        score: round(all.mean * 100, 1),
        low: num(all.lo) ? round(all.lo * 100, 1) : undefined,
        high: num(all.hi) ? round(all.hi * 100, 1) : undefined,
        cost: num(r.costPerRun) ? round(r.costPerRun, 2) : undefined,
        tokens: num(r.outTokMean) ? Math.round(r.outTokMean) : undefined,
        metrics,
      });
    }
    if (out.length < 8) throw new Error(`LabOpsBench board has ${out.length} ranked agents`);
    return out;
  },
};

export default board;
