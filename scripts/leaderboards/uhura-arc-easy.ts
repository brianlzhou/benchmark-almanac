// Uhura-ARC-Easy (arXiv:2412.00948, Table 3): ARC-Easy science questions translated into six
// low-resource African languages (Amharic, Hausa, Northern Sotho, Swahili, Yoruba, Zulu) evaluated
// in zero-shot and five-shot settings, with English reference accuracy in stats.
// Paper explicitly specifies gpt-4o-2024-08-06, gpt-4-0613, and gpt-3.5-turbo-0125.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2412.00948';

function normModel(raw: string): string {
  const s = raw
    .replace(/\bInstruct\s+Instruct\b/gi, 'Instruct')
    .replace(/\b(gemma-2-\d+b-it)\s+Instruct\b/gi, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  if (s === 'GPT-4o') return 'GPT-4o (2024-08-06)';
  if (s === 'GPT-4') return 'GPT-4 (0613)';
  if (/^GPT-3\.5-turbo$/i.test(s)) return 'GPT-3.5 Turbo (0125)';
  return s;
}

const board: Leaderboard = {
  benchmark: 'uhura-arc-easy',
  static: 'paper',
  url: 'https://arxiv.org/abs/2412.00948',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Average accuracy (%) across six African languages on Uhura-ARC-Easy under 0-shot and 5-shot prompting from Table 3, with English reference accuracy in stats.',
  parts: {
    am: 'Amharic',
    ha: 'Hausa',
    nso: 'Northern Sotho',
    sw: 'Swahili',
    yo: 'Yoruba',
    zu: 'Zulu',
  },
  stats: {
    english: { name: 'English reference accuracy', unit: '%', better: 'higher' },
  },
  aliases: {
    'GPT-4o (2024-08-06)': 'gpt-4o-aug-2024',
    'GPT-4 (0613)': 'gpt-4-jun-2023',
    'GPT-3.5 Turbo (0125)': 'gpt-3-5-turbo-jan-2024',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'LLaMA 3 8B Instruct': 'llama-3-8b',
    'Gemma-2-9b-it': 'gemma-2-9b',
    'Gemma-2-27b-it': 'gemma-2-27b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length === 18 && t[0]?.length === 17 && t[0]?.[0] === 'Models' && t[0]?.[1] === 'am' && t[0]?.[13] === 'av.');
    if (!tbl) throw new Error('Uhura-ARC-Easy Table 3 not found');

    const langs: [string, number, number][] = [
      ['am', 1, 2],
      ['ha', 3, 4],
      ['nso', 5, 6],
      ['sw', 7, 8],
      ['yo', 9, 10],
      ['zu', 11, 12],
    ];
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /Closed Models|Open Models/i.test(raw)) continue;
      const model = normModel(raw);
      for (const [setting, offset] of [['0-shot', 0], ['5-shot', 1]] as const) {
        const avg = num(r[13 + offset]);
        if (avg === undefined) continue;
        const metrics: Record<string, number> = {};
        for (const [lang, c0, c5] of langs) {
          const v = num(r[offset === 0 ? c0 : c5]);
          if (v !== undefined) metrics[lang] = v;
        }
        const en = num(r[15 + offset]);
        if (en !== undefined) metrics.english = en;
        rows.push({ model, setting, score: avg, metrics });
      }
    }
    return checked(rows, 25);
  },
};

export default board;
