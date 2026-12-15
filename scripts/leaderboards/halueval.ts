// HaluEval evaluates LLM ability to recognize hallucinated content across QA, knowledge-grounded dialogue, summarization, and general queries.
// Reads Table 5 from the arXiv HTML paper, reporting the unweighted mean classification accuracy (%) across all four tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2305.11747';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'halueval',
  url: 'https://arxiv.org/abs/2305.11747',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean of hallucination recognition accuracy (%) across QA, Dialogue, Summarization, and General queries from Table 5.',
  parts: {
    qa: 'QA',
    dialogue: 'Dialogue',
    summarization: 'Summarization',
    general: 'General',
  },
  aliases: {
    'Claude 2': 'claude-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find(
      (t) => t[0]?.[0] === 'Models' && t[0]?.includes('QA') && t[0]?.includes('Dialogue') && t[0]?.includes('Summarization') && t[0]?.includes('General'),
    );
    if (!table) throw new Error('HaluEval Table 5 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = (r[0] ?? '').trim();
      const qa = num(r[1]);
      const dialogue = num(r[2]);
      const summarization = num(r[3]);
      const general = num(r[4]);
      if (!model || qa === undefined || dialogue === undefined || summarization === undefined || general === undefined) continue;
      const score = r2((qa + dialogue + summarization + general) / 4);
      rows.push({
        model,
        score,
        metrics: { qa, dialogue, summarization, general },
      });
    }
    return checked(rows, 11);
  },
};

export default board;
