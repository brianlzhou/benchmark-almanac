// Ultrafast-Bench (naive.ai): 8-hour autonomous decode-engine optimization speedup over SGLang v0.5.21.
// Reads window.UFB from the public GitHub Pages JS data file (Apache-2.0 repository).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';

const URL = 'https://ultrafast-bench.github.io/';
const FEED = 'https://ultrafast-bench.github.io/assets/js/data.js';

interface UfbRun {
  model: string;
  harness?: string;
  effort?: string;
  group?: string;
  speedup?: number;
  ms?: number[];
  status?: string;
  cost?: number;
  outTok?: number;
  steps?: number;
}

interface UfbFeed {
  agents: UfbRun[];
  effortRuns?: UfbRun[];
}

const board: Leaderboard = {
  benchmark: 'ultrafast-bench',
  url: URL,
  feed: FEED,
  terms: 'naive.ai publishes Ultrafast-Bench publicly under the Apache-2.0 license on GitHub Pages.',
  aliases: {
    'Fable 5.2': 'claude-fable-5-2',
    'Opus 5.5': 'claude-opus-5-5',
    'Dpsk V4.1 Flash (1017)': 'deepseek-v4-1-flash-1017',
    Hy4: 'tencent-hy4',
  },
  harnesses: 'system',
  costPer: 'run',
  stats: {
    ms1k: { name: 'Latency at 1,242 tokens', unit: 'ms', better: 'lower', note: 'Milliseconds per decode round at 1,242 context tokens.' },
    ms8k: { name: 'Latency at 8,192 tokens', unit: 'ms', better: 'lower', note: 'Milliseconds per decode round at 8,192 context tokens.' },
    ms32k: { name: 'Latency at 32,768 tokens', unit: 'ms', better: 'lower', note: 'Milliseconds per decode round at 32,768 context tokens.' },
    ms128k: { name: 'Latency at 131,072 tokens', unit: 'ms', better: 'lower', note: 'Milliseconds per decode round at 131,072 context tokens.' },
    steps: { name: 'LLM calls', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const marker = js.indexOf('window.UFB');
    if (marker < 0) throw new Error('Ultrafast-Bench feed missing window.UFB');
    const brace = js.indexOf('{', marker);
    if (brace < 0) throw new Error('Ultrafast-Bench feed missing UFB object');
    const data = jsLiteral<UfbFeed>(js, brace);
    if (!Array.isArray(data?.agents)) throw new Error('Ultrafast-Bench feed missing agents array');
    const rows: LeaderboardRow[] = [];
    const pushRun = (r: UfbRun, isEffort: boolean) => {
      if (!r.model || typeof r.speedup !== 'number' || !Number.isFinite(r.speedup)) return;
      if (r.status && r.status !== 'pass') return;
      const metrics: Record<string, number> = {};
      if (Array.isArray(r.ms) && r.ms.length >= 4) {
        if (Number.isFinite(r.ms[0])) metrics.ms1k = Number(r.ms[0].toFixed(4));
        if (Number.isFinite(r.ms[1])) metrics.ms8k = Number(r.ms[1].toFixed(4));
        if (Number.isFinite(r.ms[2])) metrics.ms32k = Number(r.ms[2].toFixed(4));
        if (Number.isFinite(r.ms[3])) metrics.ms128k = Number(r.ms[3].toFixed(4));
      }
      if (typeof r.steps === 'number' && Number.isFinite(r.steps)) metrics.steps = r.steps;
      const setting = r.effort ? (isEffort ? `${r.effort} (effort sweep)` : r.effort) : isEffort ? 'effort sweep' : undefined;
      rows.push({
        model: r.model.trim(),
        score: Number(r.speedup.toFixed(4)),
        ...(r.harness ? { harness: r.harness } : {}),
        ...(setting ? { setting } : {}),
        ...(r.group === 'open' ? { open: true } : r.group === 'prop' ? { open: false } : {}),
        ...(typeof r.cost === 'number' && Number.isFinite(r.cost) && r.cost >= 0 ? { cost: r.cost } : {}),
        ...(typeof r.outTok === 'number' && Number.isFinite(r.outTok) && r.outTok > 0 ? { tokens: Math.round(r.outTok * 1_000_000) } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    };
    for (const r of data.agents) pushRun(r, false);
    for (const r of data.effortRuns ?? []) pushRun(r, true);
    if (rows.length < 12) throw new Error(`Ultrafast-Bench returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
