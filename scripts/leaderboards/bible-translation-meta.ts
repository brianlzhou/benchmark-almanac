// Meta BIBLE Translation evaluates translation of Gospel of John verses into English across 1,560 source languages using chrF++ and xCOMET.
// Table 8 of the benchmark-reporting OmniSONAR paper publishes BIBLE chrF++ and xCOMET scores for nine translation models and LLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2603.16606';

const ALIAS: Record<string, string> = {
  'Gemma3-27B': 'Gemma 3 27B',
  'Llama3.3-70B': 'Llama 3.3 70B',
};

const board: Leaderboard = {
  benchmark: 'bible-translation-meta',
  static: 'paper',
  url: 'https://arxiv.org/abs/2603.16606',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2603.16606 with robots.txt allowing HTML access.',
  headline: 'BIBLE translation chrF++ across 1,560 source languages into English (Table 8)',
  stats: {
    xcomet: { name: 'xCOMET', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const rawTables = flatPaperTables(html);
    const idx = rawTables.findIndex(tbl => {
      const g = grid(tbl);
      return g[0]?.includes('BIBLE') && g[1]?.includes('chrF++') && g[1]?.includes('xCOMET');
    });
    if (idx < 0) throw new Error('OmniSONAR BIBLE Table 8 not found');

    const raw = rawTables[idx];
    const g = grid(raw);
    const chrfCol = g[0].findIndex((h, c) => h === 'BIBLE' && g[1][c] === 'chrF++');
    const xcometCol = g[0].findIndex((h, c) => h === 'BIBLE' && g[1][c] === 'xCOMET');
    if (chrfCol < 0 || xcometCol < 0) throw new Error('BIBLE chrF++/xCOMET columns not found');

    const rows: LeaderboardRow[] = [];
    for (let r = 2; r < g.length; r++) {
      let model = (g[r][0] ?? '').trim();
      if (!model && raw[r]?.[0]?.html && /Logo_omniSONAR/i.test(raw[r][0].html)) {
        model = 'OmniSONAR';
      }
      if (!model || /^Translation Models/i.test(model)) continue;
      const score = num(g[r][chrfCol]);
      if (score === undefined) continue;
      const xcomet = num(g[r][xcometCol]);
      const metrics: Record<string, number> = {};
      if (xcomet !== undefined) metrics.xcomet = xcomet;
      rows.push({ model: ALIAS[model] ?? model, score, metrics });
    }
    return checked(rows);
  },
};

export default board;
