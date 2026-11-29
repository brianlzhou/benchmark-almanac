// MINT: Multi-turn Interaction with Tools and Language Feedback (ICLR 2024).
// Reads the official leaderboard JSON from xingyaoww/mint-bench (website/data/benchmark.json).
// Headline is 5-turn task success rate (%) with Python tools; turns 1 to 4 and 5-turn success
// with GPT-4 language feedback are kept in parts and stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const FEED = 'https://raw.githubusercontent.com/xingyaoww/mint-bench/main/website/data/benchmark.json';

interface MintEntry {
  model: string;
  size?: string;
  type?: string;
  '1'?: number | string;
  '2'?: number | string;
  '3'?: number | string;
  '4'?: number | string;
  '5'?: number | string;
  Slope?: number | string;
  rsquared?: number | string;
  'Delta Feedback'?: number | string;
  'Success Rate (5 turn) w/ GPT-4 Feedback'?: number | string;
}

function asNum(v: number | string | undefined): number | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && /^-?\d+(?:\.\d+)?$/.test(v.trim())) return Number(v.trim());
  return undefined;
}

const board: Leaderboard = {
  benchmark: 'mint',
  url: 'https://xingyaoww.github.io/mint-bench/',
  feed: FEED,
  aliases: {
    'Meta-Llama-3-70B-Instruct': 'llama-3-70b',
    'Meta-Llama-3-8B-Instruct': 'llama-3-8b',
    'Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b',
    'CodeQwen1.5-7B-Chat': 'codeqwen1-5-7b',
    'deepseek-coder-33b-instruct': 'deepseek-coder-33b',
  },
  terms: 'The MINT authors publish the leaderboard data under the repository license at https://github.com/xingyaoww/mint-bench.',
  headline: 'Five-turn task success rate (%) across 586 multi-turn tool-use tasks.',
  parts: {
    turn1: { name: 'Turn 1', group: 'Interaction turns', unit: '%' },
    turn2: { name: 'Turn 2', group: 'Interaction turns', unit: '%' },
    turn3: { name: 'Turn 3', group: 'Interaction turns', unit: '%' },
    turn4: { name: 'Turn 4', group: 'Interaction turns', unit: '%' },
    withGpt4Feedback: { name: 'Turn 5 with GPT-4 feedback', group: 'Language feedback', unit: '%' },
  },
  stats: {
    turnSlope: { name: 'Success slope per turn', unit: 'score', better: 'higher', note: 'Linear slope of success rate across turns 1 to 5.' },
    deltaFeedback: { name: 'GPT-4 feedback gain', unit: '%', better: 'higher', note: 'Absolute percentage-point gain from adding GPT-4 language feedback.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<MintEntry[]>(FEED);
    if (!Array.isArray(data) || data.length < 20) throw new Error('MINT leaderboard JSON missing rows');
    const rows: LeaderboardRow[] = [];
    for (const item of data) {
      const score = asNum(item['5']);
      if (!item.model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const t1 = asNum(item['1']);
      const t2 = asNum(item['2']);
      const t3 = asNum(item['3']);
      const t4 = asNum(item['4']);
      const fb = asNum(item['Success Rate (5 turn) w/ GPT-4 Feedback']);
      const slope = asNum(item.Slope);
      const delta = asNum(item['Delta Feedback']);
      if (t1 !== undefined) metrics.turn1 = t1;
      if (t2 !== undefined) metrics.turn2 = t2;
      if (t3 !== undefined) metrics.turn3 = t3;
      if (t4 !== undefined) metrics.turn4 = t4;
      if (fb !== undefined) metrics.withGpt4Feedback = fb;
      if (slope !== undefined) metrics.turnSlope = slope;
      if (delta !== undefined) metrics.deltaFeedback = delta;
      const paramsMatch = typeof item.size === 'string' ? item.size.match(/^(\d+(?:\.\d+)?)B$/i) : null;
      rows.push({
        model: item.model.trim(),
        score,
        params: paramsMatch ? Number(paramsMatch[1]) : undefined,
        metrics,
      });
    }
    if (rows.length < 20) throw new Error(`MINT expected at least 20 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
