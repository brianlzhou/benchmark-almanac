// TCM-Ladder (arXiv:2505.24063, Table 3): traditional Chinese medicine benchmark evaluating diagnostic
// dialogue (Ladder-Score, BLEU-4, ROUGE-L, METEOR, BERTScore) and fill-in-the-blank exact match accuracy (%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.24063';
const pct = (v: number) => Math.round(v * 10000) / 100;

function normModel(raw: string): string {
  const s = raw.replace(/\s*\(ours\)\s*$/i, '').trim();
  if (/^(?:Gemini 2\.0 Flash|Deepseek|Qwen3|Claude 3)$/i.test(s)) return `${s} (snapshot unspecified)`;
  return s;
}

const board: Leaderboard = {
  benchmark: 'tcm-ladder',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.24063',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Fill-in-the-blank exact match accuracy (%) from Table 3, with diagnostic dialogue Ladder-Score and text metrics in stats.',
  stats: {
    ladderScore: { name: 'Diagnostic dialogue Ladder-Score', unit: 'score', better: 'higher' },
    bleu4: { name: 'Diagnostic dialogue BLEU-4', unit: 'score', better: 'higher' },
    rougeL: { name: 'Diagnostic dialogue ROUGE-L', unit: 'score', better: 'higher' },
    meteor: { name: 'Diagnostic dialogue METEOR', unit: 'score', better: 'higher' },
    bertScore: { name: 'Diagnostic dialogue BERTScore', unit: 'score', better: 'higher' },
  },
  aliases: {
    'Grok 3': 'grok-3',
    'Kimi k1.5': 'kimi-k1-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 14 && t[0]?.length === 7 && /Diagnostic dialogue/i.test(t[0]?.join(' ') ?? '') && /Ladder-Score/i.test(t[1]?.[5] ?? ''));
    if (!tbl) throw new Error('TCM-Ladder Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const em = num(r[6]);
      if (!raw || em === undefined) continue;
      const metrics: Record<string, number> = {};
      const b4 = num(r[1]); if (b4 !== undefined) metrics.bleu4 = b4;
      const rl = num(r[2]); if (rl !== undefined) metrics.rougeL = rl;
      const mt = num(r[3]); if (mt !== undefined) metrics.meteor = mt;
      const bs = num(r[4]); if (bs !== undefined) metrics.bertScore = bs;
      const ls = num(r[5]); if (ls !== undefined) metrics.ladderScore = ls;
      rows.push({
        model: normModel(raw),
        score: pct(em),
        metrics,
      });
    }
    return checked(rows, 14);
  },
};

export default board;
