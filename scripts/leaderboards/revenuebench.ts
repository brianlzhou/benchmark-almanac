// RevenueBench (Snorkel AI + Rox) publishes its leaderboard in a JSON feed.
// Headline score is All-Pass (share of runs where every rubric item passed) across 3 runs per task.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://snorkel.ai/leaderboard/revenuebench/';
const FEED = 'https://snorkel.ai/benchmark-data/revenuebench_leaderboard.json';

interface RawRow {
  model: string;
  effort?: string;
  allpass: number;
  score?: number;
  criteria?: number;
  tokens?: string;
  cost?: string;
}

function parseTokens(raw?: string): number | undefined {
  if (!raw) return undefined;
  const m = raw.trim().match(/^([\d.]+)\s*([kKmMbB])?$/);
  if (!m) return undefined;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return undefined;
  const mult = m[2]?.toLowerCase() === 'm' ? 1e6 : m[2]?.toLowerCase() === 'k' ? 1e3 : m[2]?.toLowerCase() === 'b' ? 1e9 : 1;
  return Math.round(n * mult);
}

function parseCost(raw?: string): number | undefined {
  if (!raw) return undefined;
  const m = raw.trim().match(/^\$?\s*([\d.]+)$/);
  if (!m) return undefined;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : undefined;
}

const board: Leaderboard = {
  benchmark: 'revenuebench',
  url: PAGE,
  feed: FEED,
  terms: 'Snorkel website terms prohibit automated extraction and republication. The almanac credits Snorkel AI and Rox and links the source.',
  aliases: {
    'Nemotron 3 Ultra 550B': 'nemotron-3-ultra',
    'Gemini Flash 3.8': 'gemini-3-8-flash',
  },
  stats: {
    rubricScore: { name: 'Score', unit: '%', better: 'higher', note: 'Mean rubric score across completed runs.' },
    criteria: { name: 'Criteria', unit: '%', better: 'higher', note: 'Share of individual rubric criteria passed.' },
    totalTokens: { name: 'Tokens per task', unit: 'tokens', better: 'lower', note: 'Mean total tokens used per task.' },
  },
  chart: {
    title: 'All-Pass vs. cost per task',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'All-Pass', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ as_of?: string; rows: RawRow[] }>(FEED);
    const date = typeof data.as_of === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.as_of) ? data.as_of : undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of data.rows ?? []) {
      if (!r.model || typeof r.allpass !== 'number' || !Number.isFinite(r.allpass)) continue;
      const model = /^(Opus|Fable|Haiku|Sonnet)\b/.test(r.model) ? `Claude ${r.model}` : r.model;
      const metrics: Record<string, number> = {};
      if (typeof r.score === 'number' && Number.isFinite(r.score)) metrics.rubricScore = r.score;
      if (typeof r.criteria === 'number' && Number.isFinite(r.criteria)) metrics.criteria = r.criteria;
      const totalTokens = parseTokens(r.tokens);
      if (totalTokens !== undefined) metrics.totalTokens = totalTokens;
      rows.push({
        model,
        score: r.allpass,
        setting: r.effort || undefined,
        date,
        trials: 3,
        cost: parseCost(r.cost),
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    if (!rows.length) throw new Error('RevenueBench rows missing');
    return rows;
  },
};
export default board;
