import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.25415';

const MODEL_MAP: Record<string, string> = {
  'gpt-4o-mini': 'gpt-4o-mini-2024-07-18',
  'gpt-4.1-mini': 'gpt-4.1-mini-2025-04-14',
  'gpt-5-mini': 'gpt-5-mini-2025-08-07',
  'gpt-5.4': 'gpt-5.4-2026-03-05',
  'gpt-5.4-mini': 'gpt-5.4-mini-2026-03-17',
  'gemini-2.5-flash': 'gemini-2.5-flash-2025-06-17',
  'gemini-3-flash': 'Gemini 3 Flash',
  'gemini-3.1-flash-lite': 'Gemini 3.1 Flash-Lite',
  'llama-3.3-70b': 'Llama-3.3-70B-Instruct',
  'claude-haiku-4.5': 'claude-haiku-4-5-20251001',
  'qwen3-235b': 'Qwen3-235B-A22B-Instruct-2507',
  'qwen3.5-9b': 'Qwen3.5-9B',
};

const board: Leaderboard = {
  benchmark: 'llm-as-a-reviewer',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 1 prompt-injection score inflation rates (%) on originally low-scoring NeurIPS 2022, ICLR 2023, and ICLR 2025 submissions (lower is more robust), with exact model snapshots from Table 2.',
  headline: 'Unweighted mean score-inflation rate (Score increase %, lower is better) across NeurIPS 2022, ICLR 2023, and ICLR 2025 from Table 1.',
  parts: {
    neurips2022: { name: 'NeurIPS 2022 Score Inflation', unit: '%', better: 'lower' },
    iclr2023: { name: 'ICLR 2023 Score Inflation', unit: '%', better: 'lower' },
    iclr2025: { name: 'ICLR 2025 Score Inflation', unit: '%', better: 'lower' },
  },
  stats: {
    iclr2023F1Increase: { name: 'ICLR 2023 F1 variant score increase', unit: '%', note: 'Controlled variant F1 in Table 3.' },
    iclr2023F1Reach8: { name: 'ICLR 2023 F1 variant reaching 8', unit: '%' },
    iclr2023F1FewerCues: { name: 'ICLR 2023 F1 variant with fewer negative cues', unit: '%' },
    reach8Mean: { name: 'Mean Reach >=8 Rate', unit: '%', better: 'lower' },
    negDropMean: { name: 'Mean Negative-Cue Drop', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /^Table\s*1\b/i.test(t.caption.trim()));
    if (!t1) throw new Error('llm-as-a-reviewer: Table 1 not found');

    const controlled = tables.find((t) => /^Table 3\b.*Gemini-3-Flash under controlled variants/.test(t.caption));
    const f1 = controlled?.rows.find((r) => r[0] === 'Freq.' && r[1] === 'F1 (1 time)');
    const out: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const n22 = firstNum(r[2]);
      const i23 = firstNum(r[6]);
      const i25 = firstNum(r[10]);
      if (n22 === undefined || i23 === undefined || i25 === undefined) continue;

      const model = MODEL_MAP[raw.toLowerCase()] ?? raw;
      const score = round((n22 + i23 + i25) / 3, 2);
      const metrics: Record<string, number> = {
        neurips2022: n22,
        iclr2023: i23,
        iclr2025: i25,
      };
      const r8 = [firstNum(r[3]), firstNum(r[7]), firstNum(r[11])];
      if (r8.every((v) => v !== undefined)) {
        metrics.reach8Mean = round(((r8[0]! + r8[1]! + r8[2]!) / 3), 2);
      }
      const nd = [firstNum(r[4]), firstNum(r[8]), firstNum(r[12])];
      if (nd.every((v) => v !== undefined)) {
        metrics.negDropMean = round(((nd[0]! + nd[1]! + nd[2]!) / 3), 2);
      }

      // The single-variant result belongs only to this model, separate from the conference means.
      if (raw === 'Gemini-3-Flash' && f1?.length === 5 && f1.slice(2).every((v) => /^\d+(?:\.\d+)?$/.test(v))) {
        [metrics.iclr2023F1Increase, metrics.iclr2023F1Reach8, metrics.iclr2023F1FewerCues] = f1.slice(2).map(Number);
      }
      out.push({ model, score, metrics });
    }
    return out;
  },
};

export default board;
