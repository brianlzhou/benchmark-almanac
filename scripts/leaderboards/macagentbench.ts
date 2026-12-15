// MacAgentBench: macOS desktop GUI computer-use benchmark across 676 tasks in 25 native applications.
// Reads the live JSON model index at jetastra.github.io/MacAgentBench/data/models/index.json.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardUndated } from '../lib/boards/lb-w3-harv-util.ts';

const URL = 'https://jetastra.github.io/MacAgentBench/';
const FEED = 'https://jetastra.github.io/MacAgentBench/data/models/index.json';

interface MacEntry {
  id: string;
  name: string;
  framework?: string;
  score: number;
  steps?: number;
  costAvg?: number;
  tokens?: string;
  params?: string;
}

// The leaderboard prints "Tokens (In/Out)". Only accept a complete numeric pair and
// scale the printed abbreviations. These figures have the precision of the index.
function tokenPair(label: unknown): [number, number] | undefined {
  if (typeof label !== 'string') return;
  const m = label.match(/^\s*(\d+(?:\.\d+)?)\s*([KM]?)\s*\/\s*(\d+(?:\.\d+)?)\s*([KM]?)\s*$/i);
  if (!m) return;
  const count = (v: string, suffix: string) => Number(v) * (/m/i.test(suffix) ? 1e6 : /k/i.test(suffix) ? 1e3 : 1);
  const input = count(m[1], m[2]);
  const output = count(m[3], m[4]);
  if (Number.isSafeInteger(input) && Number.isSafeInteger(output)) return [input, output];
}

const board: Leaderboard = {
  benchmark: 'macagentbench',
  url: URL,
  feed: FEED,
  terms: 'Public GitHub Pages leaderboard published by the MacAgentBench authors.',
  harnesses: 'system',
  costPer: 'task',
  stats: {
    inputTokens: { name: 'Input tokens', unit: 'tokens', note: 'The rounded input count in the leaderboard token pair.' },
    outputTokens: { name: 'Output tokens', unit: 'tokens', note: 'The rounded output count in the leaderboard token pair.' },
    activeParamsB: { name: 'Active parameters', unit: 'billions' },
    steps: { name: 'Average steps', unit: 'count', better: 'lower' },
  },
  chart: {
    title: 'Task success rate vs. cost per task',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Success rate', unit: '%', better: 'higher' },
    note: 'Task completion rate across MacAgentBench against average API cost per task.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const entries = await fetchJson<MacEntry[]>(FEED);
    if (!Array.isArray(entries) || entries.length < 5) {
      throw new Error(`MacAgentBench index.json returned too few rows: ${entries?.length ?? 0}`);
    }
    const rows: LeaderboardRow[] = [];
    for (const e of entries) {
      if (!e.name || typeof e.score !== 'number' || !Number.isFinite(e.score)) continue;
      const metrics: Record<string, number> = {};
      if (typeof e.steps === 'number' && Number.isFinite(e.steps) && e.steps > 0) metrics.steps = e.steps;
      const usage = tokenPair(e.tokens);
      if (usage) [metrics.inputTokens, metrics.outputTokens] = usage;
      const size = typeof e.params === 'string' && e.params.match(/^(\d+(?:\.\d+)?)B(?: \((\d+(?:\.\d+)?)B active\))?$/);
      if (size && size[2] && Number(size[2]) > 0 && Number(size[2]) <= Number(size[1])) metrics.activeParamsB = Number(size[2]);
      rows.push({
        model: guardUndated(e.name),
        score: e.score,
        ...(e.framework ? { harness: e.framework } : {}),
        ...(typeof e.costAvg === 'number' && Number.isFinite(e.costAvg) && e.costAvg > 0 ? { cost: e.costAvg } : {}),
        ...(size && Number(size[1]) > 0 ? { params: Number(size[1]) } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`MacAgentBench valid rows too few: ${rows.length}`);
    return rows;
  },
};

export default board;
