import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.23204';

const MODEL_MAP: Record<string, string> = {
  'LLaMA3.1-8B': 'Llama-3.1-8B-Instruct',
  'LLaMA3.2-1B': 'Llama-3.2-1B-Instruct',
  'Gemma3-1B': 'Gemma 3 1B',
  'Ministral-8B': 'Ministral-8B-Instruct-2410',
};

export default {
  benchmark: 'tsaqa',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TSAQA (arXiv:${ARXIV}, CC BY 4.0) HTML Table 3.`,
  headline: 'TSAQA overall accuracy (%) across six time-series analysis task families covering true-or-false, multiple-choice, and puzzle formats from Table 3.',
  parts: {
    adTf: 'Anomaly Detection (TF)',
    clsMc: 'Classification (MC)',
    charTf: 'Characterization (TF)',
    charMc: 'Characterization (MC)',
    compTf: 'Comparison (TF)',
    compMc: 'Comparison (MC)',
    dtTf: 'Data Transform (TF)',
    dtMc: 'Data Transform (MC)',
    trTf: 'Temporal Relation (TF)',
    trMc: 'Temporal Relation (MC)',
    trPz: 'Temporal Relation (PZ)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /Main results/i.test(x.caption));
    if (!t) throw new Error('tsaqa: Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const group = (r[0] ?? '').trim();
      const raw = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const overall = firstNum(r[13]);
      if (overall === undefined) continue;
      const isSft = /Instruction Tuning/i.test(group);
      let model: string;
      if (isSft) {
        model = /^(?:ChatTime|ChatTS)$/i.test(raw) ? raw : `${raw} (TSAQA SFT)`;
      } else {
        model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      }
      const metrics: Record<string, number> = {};
      const keys = ['adTf', 'clsMc', 'charTf', 'charMc', 'compTf', 'compMc', 'dtTf', 'dtMc', 'trTf', 'trMc', 'trPz'] as const;
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[2 + i]);
        if (v !== undefined) metrics[keys[i]] = round(v, 2);
      }
      rows.push({
        model,
        score: round(overall, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 16) throw new Error(`tsaqa: expected >=16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
