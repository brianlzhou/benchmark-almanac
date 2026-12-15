// EgoSound evaluates sound-centric reasoning in egocentric first-person videos across seven question categories.
// Reads Table 3 from the EgoSound arXiv HTML paper, using Average GPT-5 judged accuracy (%) as headline and average 0 to 5 score in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2602.14122';

const firstNum = (s: string | undefined) => num((s ?? '').split('/')[0]);
const secondNum = (s: string | undefined) => num((s ?? '').split('/')[1]);

const board: Leaderboard = {
  benchmark: 'egosound',
  url: 'https://arxiv.org/abs/2602.14122',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  parts: {
    characteristics: 'Characteristics',
    counting: 'Counting',
    temporal: 'Temporal',
    location: 'Location',
    identification: 'Identification',
    causality: 'Causality',
    crossModal: 'Cross-Modal',
  },
  stats: {
    judgeScore: { name: 'GPT-5 judge score (0 to 5)', unit: 'score', better: 'higher' },
  },
  aliases: {
    'Qwen3-Omni-Thinking-30B': 'qwen3-omni-30b-a3b-thinking',
    'MiniCPM-o 2.6-8B': 'minicpm-o-2-6',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.[0] === 'Methods' && t[0]?.includes('Cross-Modal') && t[0]?.includes('Average'));
    if (!table) throw new Error('EgoSound Table 3 missing');
    const keys = ['characteristics', 'counting', 'temporal', 'location', 'identification', 'causality', 'crossModal'];
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      if (!r[0] || r[0] === r[1]) continue;
      const model = r[0].replace(/\s*\[\s*\d+\s*\]/g, '').trim();
      if (/^human$/i.test(model)) continue;
      const score = firstNum(r[8]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) metrics[k] = v;
      });
      const judge = secondNum(r[8]);
      if (judge !== undefined) metrics.judgeScore = judge;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 9);
  },
};

export default board;
