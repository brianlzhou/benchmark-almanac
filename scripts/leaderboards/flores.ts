// FLORES-101 evaluates many-to-many multilingual machine translation across 101 languages using spBLEU.
// Reads Table 30 from the Meta AI NLLB-200 arXiv PDF, comparing M2M-100, Deepnet, DeltaLM, and NLLB-200 on FLORES-101 devtest.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/pdf/2207.04672';

const board: Leaderboard = {
  benchmark: 'flores',
  url: 'https://arxiv.org/abs/2207.04672',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Average spBLEU score on FLORES-101 devtest from Table 30 of Meta AI NLLB-200 (separated by 101-language and 87-language evaluation subsets).',
  parts: {
    engToXx: 'eng_Latn-xx',
    xxToEng: 'xx-eng_Latn',
    xxToYy: 'xx-yy',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const txt = await pdfText(FEED);
    const anchor = txt.indexOf('Table 30: Comparison on FLORES-101 devtest');
    if (anchor < 0) throw new Error('FLORES-101 Table 30 missing');
    const block = txt.slice(Math.max(0, anchor - 1200), anchor);
    let setting = '';
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const sec = line.match(/^\s*(87 languages|101 languages)\s*$/);
      if (sec) {
        setting = sec[1];
        continue;
      }
      const m = line.match(/^\s*(M2M-100|Deepnet|NLLB-200|DeltaLM)\s+([\d.-]+)\/[\d.-]+\s+([\d.-]+)\/[\d.-]+\s+([\d.-]+)\/[\d.-]+\s+([\d.]+)\/[\d.-]+/);
      if (!m || !setting) continue;
      const model = m[1];
      const avg = num(m[5]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const e2x = num(m[2]); if (e2x !== undefined) metrics.engToXx = e2x;
      const x2e = num(m[3]); if (x2e !== undefined) metrics.xxToEng = x2e;
      const x2y = num(m[4]); if (x2y !== undefined) metrics.xxToYy = x2y;
      rows.push({
        model,
        setting,
        score: avg,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return checked(rows, 5);
  },
};

export default board;
