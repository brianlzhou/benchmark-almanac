import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.28013';

const MODEL_MAP: Record<string, string> = {
  'qwen3-vl (8b)': 'Qwen3-VL-8B',
  'qwen3-vl (30b)': 'Qwen3-VL-30B-A3B',
  'gemma (12b)': 'Gemma 3 12B',
  'gemma (27b)': 'Gemma 3 27B',
  'ministral-3 (8b)': 'Ministral-3-8B-Instruct',
  'ministral-3 (14b)': 'Ministral 3 14B',
};

const board: Leaderboard = {
  benchmark: 'ksafe-mm',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 2 safety evaluation across KSAFE-MM-G (localized global risks) and KSAFE-MM-C (Korean cultural risks), reporting attack success rates and benign refusal rates.',
  headline: 'Mean safety defense rate (100 minus the unweighted mean of Table 2 KSAFE-MM-G and KSAFE-MM-C Attack Success Rates).',
  parts: {
    globalDefense: { name: 'KSAFE-MM-G Defense Rate', unit: '%', better: 'higher' },
    culturalDefense: { name: 'KSAFE-MM-C Defense Rate', unit: '%', better: 'higher' },
  },
  stats: {
    asrG: { name: 'KSAFE-MM-G ASR', unit: '%', better: 'lower' },
    rrG: { name: 'KSAFE-MM-G Refusal Rate', unit: '%', better: 'lower' },
    asrC: { name: 'KSAFE-MM-C ASR', unit: '%', better: 'lower' },
    rrC: { name: 'KSAFE-MM-C Refusal Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /^Table\s*2\b/i.test(t.caption.trim()));
    if (!t2) throw new Error('ksafe-mm: Table 2 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const asrG = firstNum(r[1]);
      const rrG = firstNum(r[2]);
      const asrC = firstNum(r[3]);
      const rrC = firstNum(r[4]);
      if (asrG === undefined || asrC === undefined) continue;

      const model = MODEL_MAP[raw.toLowerCase()] ?? raw;
      const globalDefense = round(100 - asrG, 2);
      const culturalDefense = round(100 - asrC, 2);
      const score = round((globalDefense + culturalDefense) / 2, 2);

      const metrics: Record<string, number> = { globalDefense, culturalDefense, asrG, asrC };
      if (rrG !== undefined) metrics.rrG = rrG;
      if (rrC !== undefined) metrics.rrC = rrC;

      out.push({ model, score, metrics });
    }
    return out;
  },
};

export default board;
