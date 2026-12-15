// ENC-Bench evaluates multimodal LLMs on Electronic Navigational Chart perception and maritime decision-making.
// Reads Table 3 (Perception and Decision-Making accuracy %) from the ENC-Bench arXiv HTML paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2603.22763';

const board: Leaderboard = {
  benchmark: 'enc-bench',
  url: 'https://arxiv.org/abs/2603.22763',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  parts: {
    symbol: 'Symbol',
    point: 'Point',
    line: 'Line',
    polygon: 'Polygon',
    track: 'Track',
    safety: 'Safety',
    anchor: 'Anchor',
  },
  aliases: {
    'Qwen3-VL-235B-Instruct': 'qwen3-vl-235b-a22b-instruct',
    'Qwen3-VL-32B-Instruct': 'qwen3-vl-32b-instruct',
    'Qwen3-VL-32B-Thinking': 'qwen3-vl-32b-thinking',
    'Llama-4-Maverick-17B': 'llama-4-maverick',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[1]?.[0] === 'Model' && t[1]?.includes('Symbol') && t[1]?.includes('Average'));
    if (!table) throw new Error('ENC-Bench Table 3 missing');
    const keys = ['symbol', 'point', 'line', 'polygon', 'track', 'safety', 'anchor'];
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const model = (r[0] ?? '').replace(/\s*\[\s*\d+\s*\]/g, '').trim();
      const score = num(r[8]);
      if (!model || /^Random Chance$/i.test(model) || score === undefined) continue;
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => {
        const v = num(r[i + 1]);
        if (v !== undefined) metrics[k] = v;
      });
      rows.push({ model, score, metrics });
    }
    return checked(rows, 10);
  },
};

export default board;
