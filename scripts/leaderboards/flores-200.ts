// FLORES-200 evaluates many-to-many multilingual machine translation across 200 languages using chrF++ and spBLEU.
// Reads Table 41 from the Meta AI NLLB-200 arXiv PDF, reporting average chrF++ on FLORES-200 devtest across eng_Latn-xx, xx-eng_Latn, and xx-yy.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/pdf/2207.04672';

const board: Leaderboard = {
  benchmark: 'flores-200',
  url: 'https://arxiv.org/abs/2207.04672',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Average chrF++ score on FLORES-200 devtest across all directions from Table 41 of the NLLB-200 paper.',
  parts: {
    engToXx: 'eng_Latn-xx (all 201 pairs)',
    xxToEng: 'xx-eng_Latn (all 201 pairs)',
    xxToYy: 'xx-yy (200 sampled pairs)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const txt = await pdfText(FEED);
    const anchor = txt.indexOf('Table 41: Distillation of NLLB-200');
    if (anchor < 0) throw new Error('FLORES-200 Table 41 missing');
    const block = txt.slice(Math.max(0, anchor - 1400), anchor);
    const labelMap: Record<string, string> = {
      'NLLB-200|54B': 'NLLB-200 54B MoE',
      'dense baseline|1.3B': 'NLLB-200 Dense Baseline 1.3B',
      'dense distilled|1.3B': 'NLLB-200 Distilled 1.3B',
      'dense baseline|615M': 'NLLB-200 Dense Baseline 615M',
      'dense distilled|615M': 'NLLB-200 Distilled 615M',
    };
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.match(/^\s*(NLLB-200|dense baseline|dense distilled)\s+(\d+(?:\.\d+)?[BM])\s+([\d.]+)\s+[\d.]+\s+[\d.]+\s+[\d.]+\s+([\d.]+)\s+[\d.]+\s+[\d.]+\s+[\d.]+\s+([\d.]+)\s+([\d.]+)/);
      if (!m) continue;
      const model = labelMap[`${m[1]}|${m[2]}`];
      const engToXx = num(m[3]);
      const xxToEng = num(m[4]);
      const xxToYy = num(m[5]);
      const avg = num(m[6]);
      if (!model || engToXx === undefined || xxToEng === undefined || xxToYy === undefined || avg === undefined) continue;
      rows.push({
        model,
        score: avg,
        metrics: { engToXx, xxToEng, xxToYy },
      });
    }
    return checked(rows, 5);
  },
};

export default board;
