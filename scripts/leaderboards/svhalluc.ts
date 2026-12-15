import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.02642';

const MODEL_MAP: Record<string, string> = {
  'Gemini 2.5 Pro': 'Gemini 2.5 Pro',
  'VideoLLaMA 2': 'VideoLLaMA 2',
  'Qwen2.5-Omni': 'Qwen2.5-Omni (size unspecified)',
  'Qwen3-Omni': 'Qwen3-Omni (variant unspecified)',
};

export default {
  benchmark: 'svhalluc',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SVHalluc (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2 and 3.`,
  headline:
    'Unweighted mean accuracy (%) across all six semantic and temporal speech-vision hallucination tasks from Tables 2 and 3, with per-task accuracies in parts and semantic/temporal averages and F1 scores in stats.',
  parts: {
    gsaAcc: { name: 'Global Semantic Alignment (GSA)', group: 'Semantic Hallucination' },
    fgsaAcc: { name: 'Fine-Grained Semantic Alignment (FGSA)', group: 'Semantic Hallucination' },
    cmsbAcc: { name: 'Cross-Modal Semantic Binding (CMSB)', group: 'Semantic Hallucination' },
    taAcc: { name: 'Temporal Alignment (TA)', group: 'Temporal Hallucination' },
    tfAcc: { name: 'Temporal Forecasting (TF)', group: 'Temporal Hallucination' },
    cmtbAcc: { name: 'Cross-Modal Temporal Binding (CMTB)', group: 'Temporal Hallucination' },
  },
  stats: {
    gsaPrecision: { name: 'GSA precision', unit: '%', better: 'higher' },
    gsaRecall: { name: 'GSA recall', unit: '%', better: 'higher' },
    fgsaPrecision: { name: 'FGSA precision', unit: '%', better: 'higher' },
    fgsaRecall: { name: 'FGSA recall', unit: '%', better: 'higher' },
    cmsbPrecision: { name: 'CMSB precision', unit: '%', better: 'higher' },
    cmsbRecall: { name: 'CMSB recall', unit: '%', better: 'higher' },
    taPrecision: { name: 'TA precision', unit: '%', better: 'higher' },
    taRecall: { name: 'TA recall', unit: '%', better: 'higher' },
    semanticAvg: { name: 'Semantic Hallucination Mean Accuracy', unit: '%', better: 'higher' },
    temporalAvg: { name: 'Temporal Hallucination Mean Accuracy', unit: '%', better: 'higher' },
    gsaF1: { name: 'GSA F1', unit: '%', better: 'higher' },
    fgsaF1: { name: 'FGSA F1', unit: '%', better: 'higher' },
    cmsbF1: { name: 'CMSB F1', unit: '%', better: 'higher' },
    taF1: { name: 'TA F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t2 = tables.find((t) => /Table 2\b/i.test(t.caption) && /semantic hallucination/i.test(t.caption));
    const t3 = tables.find((t) => /Table 3\b/i.test(t.caption) && /temporal hallucination/i.test(t.caption));
    if (!t2 || !t3) throw new Error('svhalluc: Table 2 or Table 3 not found');

    const semMap = new Map<
      string,
      { detail: Record<string, number>; gsaAcc: number; fgsaAcc: number; cmsbAcc: number; gsaF1?: number; fgsaF1?: number; cmsbF1?: number }
    >();
    for (const r of t2.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^random/i.test(raw)) continue;
      const gsaAcc = firstNum(r[1]);
      const gsaF1 = firstNum(r[4]);
      const fgsaAcc = firstNum(r[5]);
      const fgsaF1 = firstNum(r[8]);
      const cmsbAcc = firstNum(r[9]);
      const cmsbF1 = firstNum(r[12]);
      if (gsaAcc === undefined || fgsaAcc === undefined || cmsbAcc === undefined) continue;
      const detail: Record<string, number> = {};
      for (const [i, key] of ['gsa', 'fgsa', 'cmsb'].entries()) {
        const precision = firstNum(r[4 * i + 2]);
        const recall = firstNum(r[4 * i + 3]);
        if (precision !== undefined) detail[key + 'Precision'] = precision;
        if (recall !== undefined) detail[key + 'Recall'] = recall;
      }
      semMap.set(raw, { detail, gsaAcc, fgsaAcc, cmsbAcc, gsaF1, fgsaF1, cmsbF1 });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^random/i.test(raw)) continue;
      const sem = semMap.get(raw);
      if (!sem) continue;

      const taAcc = firstNum(r[1]);
      const taF1 = firstNum(r[4]);
      const tfAcc = firstNum(r[5]);
      const cmtbAcc = firstNum(r[6]);
      if (taAcc === undefined || tfAcc === undefined || cmtbAcc === undefined) continue;

      const semanticAvg = round((sem.gsaAcc + sem.fgsaAcc + sem.cmsbAcc) / 3, 2);
      const temporalAvg = round((taAcc + tfAcc + cmtbAcc) / 3, 2);
      const overall = round((sem.gsaAcc + sem.fgsaAcc + sem.cmsbAcc + taAcc + tfAcc + cmtbAcc) / 6, 2);

      const metrics: Record<string, number> = {
        ...sem.detail,
        gsaAcc: round(sem.gsaAcc, 2),
        fgsaAcc: round(sem.fgsaAcc, 2),
        cmsbAcc: round(sem.cmsbAcc, 2),
        taAcc: round(taAcc, 2),
        tfAcc: round(tfAcc, 2),
        cmtbAcc: round(cmtbAcc, 2),
        semanticAvg,
        temporalAvg,
      };
      if (sem.gsaF1 !== undefined) metrics.gsaF1 = round(sem.gsaF1, 2);
      if (sem.fgsaF1 !== undefined) metrics.fgsaF1 = round(sem.fgsaF1, 2);
      if (sem.cmsbF1 !== undefined) metrics.cmsbF1 = round(sem.cmsbF1, 2);
      if (taF1 !== undefined) metrics.taF1 = round(taF1, 2);
      const precision = firstNum(r[2]);
      const recall = firstNum(r[3]);
      if (precision !== undefined) metrics.taPrecision = precision;
      if (recall !== undefined) metrics.taRecall = recall;

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: overall,
        metrics,
      });
    }

    if (rows.length < 6) throw new Error(`svhalluc: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
