// US-DermMCQA (Google) evaluates 4-option dermatology image classification across 1,996 patient cases spanning 136 skin conditions.
// Table 8 and Appendix summary table of the benchmark-introducing MedGemma Technical Report publish zero-shot accuracy (%) for 6 multimodal models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2507.05201';

const board: Leaderboard = {
  benchmark: 'dermmcqa-google',
  static: 'paper',
  url: 'https://arxiv.org/abs/2507.05201',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2507.05201 with robots.txt allowing HTML access.',
  aliases: {
    'Gemma 3 4B': 'gemma-3-4b',
    'Gemma 3 27B': 'gemma-3-27b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t8 = ts.find((g) => g[1]?.[1] === 'Dataset' && g.some((r) => /US-Derm\s*MCQA/i.test(r[1] ?? '')));
    if (!t8) throw new Error('MedGemma Table 8 (US-Derm MCQA) not found');

    const headers = t8[1];
    const dermRow = t8.find((r) => /US-Derm\s*MCQA/i.test(r[1] ?? ''));
    if (!dermRow) throw new Error('US-Derm MCQA row not found in Table 8');

    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (let col = 3; col < headers.length; col++) {
      let model = (headers[col] ?? '').trim();
      const score = num(dermRow[col]);
      if (!model || score === undefined) continue;
      if (/^Gemini\s*v?2\.5\s*Flash$/i.test(model)) model = 'Gemini 2.5 Flash (snapshot unspecified)';
      else if (/^Gemini\s*v?2\.5\s*Pro$/i.test(model)) model = 'Gemini 2.5 Pro (snapshot unspecified)';
      seen.add(model);
      rows.push({ model, setting: 'Zero-shot', score });
    }

    const tSum = ts.find((g) => g[0]?.[0] === 'Task' && g[0]?.[4] === 'MedGemma 27B Multimodal' && g.some((r) => /^DermMCQA$/i.test(r[0] ?? '')));
    if (tSum) {
      const row27 = tSum.find((r) => /^DermMCQA$/i.test(r[0] ?? ''));
      const s27 = num(row27?.[4]);
      if (s27 !== undefined && !seen.has('MedGemma 27B')) {
        rows.push({ model: 'MedGemma 27B', setting: 'Zero-shot', score: s27 });
      }
    }
    return checked(rows, 5);
  },
};

export default board;
