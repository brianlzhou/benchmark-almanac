import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function parseParenCi(cell: string | undefined): { low?: number; high?: number } {
  if (!cell) return {};
  const m = cell.match(/\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/);
  if (!m) return {};
  return { low: Number(m[1]), high: Number(m[2]) };
}

function mapArfModel(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  if (/^GPT-5\s*\(text\)$/i.test(s)) return { model: 'GPT-5', setting: 'text-only' };
  if (/^Qwen3\s+32B$/i.test(s)) return { model: 'Qwen3-32B', setting: 'text-only' };
  if (/^Qwen3-VL\s+8B$/i.test(s)) return { model: 'Qwen3-VL-8B (variant unspecified)' };
  if (/^Qwen3-VL\s+32B$/i.test(s)) return { model: 'Qwen3-VL-32B (variant unspecified)' };
  if (/^Qwen3-VL\s+32B\s*\(post-trained\)$/i.test(s)) return { model: 'Qwen3-VL-32B-ARFBench-PostTrained' };
  return { model: guardSnapshot(s) };
}

const SKIP_RE = /^(?:Random Choice|Per-category Frequent Choice|Non-domain Experts|Domain Experts|Model-Expert Oracle|Baselines|Large Language Models|Vision-Language Models|Post-Trained Foundation Models)/i;

const board: Leaderboard = {
  benchmark: 'arfbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.21199',
  feed: 'https://arxiv.org/html/2604.21199',
  terms: 'Table 3 from the ARFBench paper (arXiv:2604.21199, CC BY 4.0).',
  headline: 'Overall accuracy (%) across 750 time-series incident QA questions with 95% bootstrap confidence intervals.',
  parts: {
    tier1: 'Tier I',
    tier2: 'Tier II',
    tier3: 'Tier III',
  },
  stats: {
    macroF1: { name: 'Macro F1', unit: '%', better: 'higher' },
    f1Tier1: { name: 'Tier I F1', unit: '%', better: 'higher' },
    f1Tier2: { name: 'Tier II F1', unit: '%', better: 'higher' },
    f1Tier3: { name: 'Tier III F1', unit: '%', better: 'higher' },
    textOnlyAcc: { name: 'Text-Only Control Accuracy', unit: '%', better: 'higher', note: 'Accuracy (%) when given text-serialized time series instead of chart images (Table 3).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.21199');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+3\b/i.test(x.caption) && /Accuracy and multiclass macro-F1 on ARFBench/i.test(x.caption));
    if (!t) throw new Error('ARFBench Table 3 not found');

    const textControl = new Map<string, number>();
    for (const r of t.rows.slice(2)) {
      const name = r[0]?.trim() ?? '';
      if (/^GPT-5\s*\(text\)$/i.test(name)) {
        const acc = firstNum(r[1]);
        if (acc !== undefined) textControl.set('GPT-5', acc);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = r[0]?.trim() ?? '';
      if (!name || SKIP_RE.test(name) || isRefRow(name) || /^GPT-5\s*\(text\)$/i.test(name)) continue;
      const acc = firstNum(r[1]);
      if (acc === undefined) continue;
      const ci = parseParenCi(r[1]);
      const tier1 = firstNum(r[2]);
      const tier2 = firstNum(r[3]);
      const tier3 = firstNum(r[4]);
      const macroF1 = firstNum(r[5]);
      const f1Tier1 = firstNum(r[6]);
      const f1Tier2 = firstNum(r[7]);
      const f1Tier3 = firstNum(r[8]);
      const { model, setting } = mapArfModel(name);
      const txtAcc = !setting ? textControl.get(model) : undefined;
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: acc,
        ...(ci.low !== undefined && ci.high !== undefined ? { low: ci.low, high: ci.high } : {}),
        metrics: {
          ...(tier1 !== undefined ? { tier1 } : {}),
          ...(tier2 !== undefined ? { tier2 } : {}),
          ...(tier3 !== undefined ? { tier3 } : {}),
          ...(macroF1 !== undefined ? { macroF1 } : {}),
          ...(f1Tier1 !== undefined ? { f1Tier1 } : {}),
          ...(f1Tier2 !== undefined ? { f1Tier2 } : {}),
          ...(f1Tier3 !== undefined ? { f1Tier3 } : {}),
          ...(txtAcc !== undefined ? { textOnlyAcc: txtAcc } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
