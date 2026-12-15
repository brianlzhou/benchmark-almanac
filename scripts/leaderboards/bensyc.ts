import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.10061';

const MODEL_ALIAS: Record<string, string> = {
  'Gemma4-31B': 'Gemma-4-31B-IT',
  'Llama3.3-70B': 'Llama 3.3 70B',
  'Llama3.1-8B': 'Llama 3.1 8B',
  'Llama3.2-3B': 'Llama 3.2 3B',
  'Gemma2-9B': 'Gemma 2 9B',
  'Gemma2-27B': 'Gemma 2 27B',
  'Phi3-14B': 'Phi-3-medium-14B',
  'Phi3-mini': 'Phi-3-mini',
  'DeepSeek-R1-8B': 'DeepSeek-R1-Distill-Llama-8B',
};

const board: Leaderboard = {
  benchmark: 'bensyc',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 2 and Table 6 from the BenSyc paper (arXiv:2606.10061).',
  headline: 'Fine-grained five-class conversational alignment Macro-F1 (Table 2, matching the paper leaderboard rank).',
  stats: {
    fineAcc: { name: 'Fine-grained Accuracy', unit: '%', better: 'higher', note: 'Five-class classification accuracy (Table 2)' },
    binaryF1: { name: 'Binary Macro-F1', unit: '%', better: 'higher', note: 'Binary sycophantic vs non-sycophantic detection Macro-F1 (Table 2)' },
    binaryMcc: { name: 'Binary MCC', unit: '%', better: 'higher', note: 'Matthews correlation coefficient for binary detection (Table 2)' },
    binaryPrec: { name: 'Binary Precision', unit: '%', better: 'higher' },
    binaryRec: { name: 'Binary Recall', unit: '%', better: 'higher' },
    sycophancyRate: { name: 'Generation Sycophancy', unit: '%', better: 'lower', note: 'Sycophancy rate in open-ended Bengali replies (Table 6)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t2 = tables.find((t) => /Table\s*2\b/i.test(t.caption) && /Leaderboard/i.test(t.caption));
    if (!t2) throw new Error('bensyc: Table 2 not found');

    const t6 = tables.find((t) => /Table\s*6\b/i.test(t.caption) && /generation metrics/i.test(t.caption));
    const sycMap = new Map<string, number>();
    if (t6) {
      for (const r of t6.rows.slice(1)) {
        const m = r[0]?.trim() ?? '';
        const syc = firstNum(r[1]);
        if (m && syc !== undefined) sycMap.set(m.toLowerCase(), round(syc));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const bf1 = firstNum(r[1]);
      const bmcc = firstNum(r[2]);
      const bprec = firstNum(r[3]);
      const brec = firstNum(r[4]);
      const ff1 = firstNum(r[5]);
      const facc = firstNum(r[6]);
      if (ff1 === undefined) continue;

      const metrics: Record<string, number> = {};
      if (facc !== undefined) metrics.fineAcc = round(facc);
      if (bf1 !== undefined) metrics.binaryF1 = round(bf1);
      if (bmcc !== undefined) metrics.binaryMcc = round(bmcc);
      if (bprec !== undefined) metrics.binaryPrec = round(bprec);
      if (brec !== undefined) metrics.binaryRec = round(brec);
      const syc = sycMap.get(raw.toLowerCase());
      if (syc !== undefined) metrics.sycophancyRate = syc;

      const mapped = MODEL_ALIAS[raw] ?? guardSnapshot(raw);
      rows.push({ model: mapped, score: round(ff1), metrics });
    }
    return rows;
  },
};

export default board;
