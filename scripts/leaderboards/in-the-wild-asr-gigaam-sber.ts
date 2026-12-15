// GigaAM In-the-Wild ASR (Sber) evaluates crowdsourced speech transcription across Russian, Kazakh, Kyrgyz, and Uzbek internal test splits.
// Table 1 of the benchmark-introducing GigaAM Multilingual technical report publishes Word Error Rate (WER %, lower is better) across all four internal language splits for four ASR models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2607.10371';

const LANGS = ['Russian', 'Kazakh', 'Kyrgyz', 'Uzbek'] as const;

const ALIAS: Record<string, string> = {
  'Whisper large v3': 'Whisper large-v3',
};

const board: Leaderboard = {
  benchmark: 'in-the-wild-asr-gigaam-sber',
  static: 'paper',
  url: 'https://arxiv.org/abs/2607.10371',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2607.10371 with robots.txt allowing HTML access.',
  headline: 'Mean Word Error Rate (WER %, lower is better) across all 4 GigaAM internal in-the-wild splits (Table 1)',
  parts: {
    russian: 'Russian Internal',
    kazakh: 'Kazakh Internal',
    kyrgyz: 'Kyrgyz Internal',
    uzbek: 'Uzbek Internal',
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      tbl => tbl[0]?.[0] === 'Lang' && tbl[0]?.[1] === 'Split' && tbl[0]?.includes('GigaAM Multilingual'),
    );
    if (!t) throw new Error('GigaAM Multilingual Table 1 not found');

    const internalRows = new Map<string, string[]>();
    for (const r of t.slice(1)) {
      if ((r[1] ?? '').trim() === 'Internal' && (LANGS as readonly string[]).includes(r[0])) {
        internalRows.set(r[0], r);
      }
    }
    if (internalRows.size !== LANGS.length) {
      throw new Error(`Expected ${LANGS.length} Internal language rows, got ${internalRows.size}`);
    }

    const rows: LeaderboardRow[] = [];
    for (let c = 2; c < t[0].length; c++) {
      const rawModel = (t[0][c] ?? '').trim();
      if (!rawModel) continue;
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (const lang of LANGS) {
        const v = num(internalRows.get(lang)![c]);
        if (v === undefined) throw new Error(`Missing ${lang} Internal WER for ${rawModel}`);
        vals.push(v);
        metrics[lang.toLowerCase()] = v;
      }
      const mean = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
      rows.push({
        model: ALIAS[rawModel] ?? rawModel,
        score: mean,
        metrics,
      });
    }
    return checked(rows);
  },
};

export default board;
