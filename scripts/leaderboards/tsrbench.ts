import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.18744';

// Exact Hugging Face model checkpoints verified in paper Table 5.
const MODEL_MAP: Record<string, string> = {
  'DeepSeek-V3.2': 'DeepSeek-V3.2-Exp',
  'Qwen3-235B-A22B': 'Qwen3-235B-A22B-Instruct-2507',
  'Qwen3-VL-8B': 'Qwen3-VL-8B-Instruct',
  'Qwen3-VL-32B': 'Qwen3-VL-32B-Instruct',
  'Qwen3-VL-235B-A22B': 'Qwen3-VL-235B-A22B-Instruct',
  'Phi4-Multimodal-8B': 'Phi-4-multimodal-instruct',
  'MiniCPM-V-4.5-8B': 'MiniCPM-V-4.5',
  'Gemma3-12B-it': 'Gemma 3 12B',
  'Gemma3-27B-it': 'Gemma 3 27B',
  'InternLM3-8B': 'InternLM3-8B-Instruct',
  'Qwen2.5-3B': 'Qwen2.5-3B-Instruct',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
  'Qwen2.5-VL-3B': 'Qwen2.5-VL-3B-Instruct',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Qwen2.5-VL-72B': 'Qwen2.5-VL-72B-Instruct',
  'Llama-4-Scout-17B-16E': 'Llama 4 Scout',
  'Claude-4.5-Haiku': 'Claude Haiku 4.5',
};

const PART_KEYS = ['pr', 'nu', 'ad', 'ca', 'er', 'cd', 'ar', 'tr', 'nr', 'dr', 'ir', 'tsf', 'ep', 'qualDm', 'quantDm'] as const;

export default {
  benchmark: 'tsrbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TSRBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline: 'TSRBench overall accuracy (%) across 4,125 multimodal time-series reasoning tasks spanning 15 perception, reasoning, prediction, and decision-making subtasks from Table 2.',
  parts: {
    pr: 'Pattern Recognition',
    nu: 'Noise Understanding',
    ad: 'Anomaly Detection',
    ca: 'Causality Analysis',
    er: 'Etiological Reasoning',
    cd: 'Comparative Diagnostics',
    ar: 'Abductive Reasoning',
    tr: 'Temporal Reasoning',
    nr: 'Numerical Reasoning',
    dr: 'Deductive Reasoning',
    ir: 'Inductive Reasoning',
    tsf: 'Time-Series Forecasting',
    ep: 'Event Prediction',
    qualDm: 'Qualitative Decision-Making',
    quantDm: 'Quantitative Decision-Making',
  },
  stats: {
    textOnlyAcc: { name: 'Text-only input accuracy', unit: '%', better: 'higher' },
    visualOnlyAcc: { name: 'Visual-only input accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /TSRBench/i.test(x.caption));
    if (!t) throw new Error('tsrbench: Table 2 not found');

    const tvModels = new Set<string>();
    const textOnly = new Map<string, number>();
    const visOnly = new Map<string, number>();

    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const overall = firstNum(r[16]);
      if (!raw || overall === undefined) continue;
      const mTv = raw.match(/^(.+?)\s*\(T\+V\)$/i);
      if (mTv) tvModels.add(mTv[1].trim().toLowerCase());
      const mT = raw.match(/^(.+?)\s*\(T\)$/i);
      if (mT) textOnly.set(mT[1].trim().toLowerCase(), round(overall, 1));
      const mV = raw.match(/^(.+?)\s*\(V\)$/i);
      if (mV) visOnly.set(mV[1].trim().toLowerCase(), round(overall, 1));
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /as Input$/i.test(raw)) continue;
      const overall = firstNum(r[16]);
      if (overall === undefined) continue;

      const modM = raw.match(/^(.+?)\s*\((T\+V|T|V)\)$/i);
      let base = modM ? modM[1].trim() : raw;
      const mod = modM ? modM[2].toUpperCase() : '';
      // For multimodal models evaluated under (T), (V), and (T+V), keep only the primary (T+V) row and store (T)/(V) in stats.
      if ((mod === 'T' || mod === 'V') && tvModels.has(base.toLowerCase())) continue;

      let setting: string | undefined;
      if (/-high$/i.test(base)) {
        base = base.replace(/-high$/i, '').trim();
        setting = 'high';
      } else if (/^(?:o4-mini|GPT-5(?:-mini)?)$/i.test(base)) {
        setting = 'low';
      }

      const model = guardSnapshot(MODEL_MAP[base] ?? base);
      const metrics: Record<string, number> = {};
      for (let i = 0; i < PART_KEYS.length; i++) {
        const v = firstNum(r[1 + i]);
        if (v !== undefined) metrics[PART_KEYS[i]] = round(v, 1);
      }
      if (mod === 'T+V' && setting === 'low') {
        const tAcc = textOnly.get(base.toLowerCase());
        const vAcc = visOnly.get(base.toLowerCase());
        if (tAcc !== undefined) metrics.textOnlyAcc = tAcc;
        if (vAcc !== undefined) metrics.visualOnlyAcc = vAcc;
      }

      rows.push({
        model,
        score: round(overall, 1),
        ...(setting ? { setting } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 35) throw new Error(`tsrbench: expected >=35 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
