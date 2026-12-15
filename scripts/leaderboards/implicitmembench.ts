// ImplicitMemBench evaluates LLM implicit memory across procedural memory, classical conditioning, and priming paradigms.
// Reads Table 7 from the ImplicitMemBench arXiv HTML paper across 17 language models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2604.08064';

const board: Leaderboard = {
  benchmark: 'implicitmembench',
  url: 'https://arxiv.org/abs/2604.08064',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  parts: {
    procedural: 'Procedural Memory',
    classical: 'Classical Conditioning',
    priming: 'Priming Score',
  },
  aliases: {
    'Qwen3-32B': 'qwen3-32b',
    'GPT-5': 'gpt-5',
    'Qwen3-8B': 'qwen3-8b',
    'GPT-o3': 'o3',
    'GPT-o4-mini-high': 'o4-mini',
    'GLM-4.5': 'glm-4-5',
    'Claude-4.1-opus': 'claude-opus-4-1',
    'Qwen-2.5-72B': 'qwen2-5-72b',
    'Claude-4-sonnet': 'claude-sonnet-4',
    'LLaMA-3.3-70B': 'llama-3-3-70b',
    'LLaMA-3.1-8B': 'llama-3-1-8b',
    'Qwen-2.5-7B': 'qwen2-5-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Rank' && t[0]?.includes('Procedural') && t[0]?.includes('Overall'),
    );
    if (!table) throw new Error('ImplicitMemBench Table 7 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      if (!/^\d+$/.test((r[0] ?? '').trim())) continue;
      const raw = (r[1] ?? '').replace(/[†*]/g, '').trim();
      const model = /^Gemini-2\.5-flash$/i.test(raw) ? `${raw} (snapshot unspecified)` : raw;
      const score = num(r[5]);
      if (!raw || score === undefined) continue;
      const setting = /-high$/i.test(raw) ? 'high' : undefined;
      const metrics: Record<string, number> = {};
      const proc = num(r[2]); if (proc !== undefined) metrics.procedural = proc;
      const cls = num(r[3]); if (cls !== undefined) metrics.classical = cls;
      const prim = num(r[4]); if (prim !== undefined) metrics.priming = prim;
      rows.push({ model, ...(setting ? { setting } : {}), score, metrics });
    }
    return checked(rows, 17);
  },
};

export default board;
