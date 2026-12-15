// GRACE evaluates step-level reasoning faithfulness detection and error categorization across grounding and inference tracks.
// Reads Table 3 from the GRACE arXiv HTML paper, using Average Step F1 (%) as headline with Average Category Macro-F1 in stats and four dataset Step F1 scores in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2606.16151';

const board: Leaderboard = {
  benchmark: 'grace',
  url: 'https://arxiv.org/abs/2606.16151',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Average step-level binary faithfulness F1 (%) across four datasets from Table 3, with 4-class error-category macro-F1 in stats.',
  parts: {
    musique: 'MuSiQue (Grounding Step F1)',
    wiki2mhqa: '2WikiMHQA (Grounding Step F1)',
    logiqa: 'LogiQA (Inference Step F1)',
    reclor: 'ReClor (Inference Step F1)',
  },
  stats: {
    avgCatF1: { name: 'Average Category Macro-F1', unit: '%', better: 'higher' },
  },
  aliases: {
    'Gemini-3.1-Pro': 'gemini-3-1-pro',
    'GPT-5.4': 'gpt-5-4',
    'Gemini-3-Flash': 'gemini-3-flash',
    'GPT-5.4-mini': 'gpt-5-4-mini',
    'Qwen3.5-27B': 'qwen3-5-27b',
    'Qwen3-14B': 'qwen3-14b',
    'Qwen3-8B': 'qwen3-8b',
    'Llama-3.1-8B': 'llama-3-1-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find(
      (t) => t[0]?.[0] === 'Model' && t[0]?.includes('GRACE-Grounding') && t[0]?.includes('GRACE-Inference'),
    );
    if (!table) throw new Error('GRACE Table 3 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(3)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[9]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const m1 = num(r[1]); if (m1 !== undefined) metrics.musique = m1;
      const m2 = num(r[3]); if (m2 !== undefined) metrics.wiki2mhqa = m2;
      const m3 = num(r[5]); if (m3 !== undefined) metrics.logiqa = m3;
      const m4 = num(r[7]); if (m4 !== undefined) metrics.reclor = m4;
      const cat = num(r[10]); if (cat !== undefined) metrics.avgCatF1 = cat;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 13);
  },
};

export default board;
