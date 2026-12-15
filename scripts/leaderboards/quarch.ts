import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.22087';

const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'GPT-5 (Non-Reasoning)': { model: 'GPT-5', setting: 'Non-reasoning' },
  'Claude-3.7-Sonnet-Thinking': { model: 'Claude 3.7 Sonnet', setting: 'Thinking' },
  'Qwen3-VL-32B-NonThinking-Instruct': { model: 'Qwen3-VL-32B-Instruct' },
  'Llama-3.2-11B': { model: 'Llama-3.2-11B-Vision-Instruct' },
};

export default {
  benchmark: 'quarch',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from QuArch (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 6 and 7.`,
  headline:
    'QuArch-Reasoning overall per-generation accuracy (%) across Analyze, Design, and Implement skills on the full multimodal benchmark in Table 6 (excluding text-only models evaluated only on the text-only subset), with Recall and modality splits from Table 7 in parts.',
  aliases: {
    'Llama-3.2-11B-Vision-Instruct': 'llama-3-2-11b',
    'Mistral-Small-3.2-24B-Instruct': 'mistral-small-3-2',
    'Qwen3-VL-32B-Instruct': 'qwen3-vl-32b-instruct',
  },
  parts: {
    recall: { name: 'Recall', group: 'Skill' },
    analyze: { name: 'Analyze', group: 'Skill' },
    design: { name: 'Design', group: 'Skill' },
    implement: { name: 'Implement', group: 'Skill' },
    textMcq: { name: 'Text-Only MCQ', group: 'Format and Modality' },
    textFrq: { name: 'Text-Only FRQ', group: 'Format and Modality' },
    multimodalFrq: { name: 'Multimodal FRQ', group: 'Format and Modality' },
    allFrq: { name: 'All FRQ', group: 'Format and Modality' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t6 = tables.find(
      (x) => /Table\s*6\b/i.test(x.caption) && /four skills in QuArch/i.test(x.caption),
    );
    const t7 = tables.find(
      (x) => /Table\s*7\b/i.test(x.caption) && /evaluation type and modality/i.test(x.caption),
    );
    if (!t6 || !t7) throw new Error('quarch: Tables 6 and 7 not found');

    const t7ByModel = new Map<string, Record<string, number>>();
    let inTextOnlyT7 = false;
    for (const r of t7.rows.slice(2)) {
      const m = (r[0] ?? '').trim();
      if (/^Text-Only Models/i.test(m)) {
        inTextOnlyT7 = true;
        continue;
      }
      if (inTextOnlyT7 || !m || /^(Closed-Source|Open-Source)/i.test(m)) continue;
      const rec: Record<string, number> = {};
      const tMcq = firstNum(r[1]);
      const tFrq = firstNum(r[2]);
      const mFrq = firstNum(r[3]);
      const aFrq = firstNum(r[4]);
      if (tMcq !== undefined) rec.textMcq = tMcq;
      if (tFrq !== undefined) rec.textFrq = tFrq;
      if (mFrq !== undefined) rec.multimodalFrq = mFrq;
      if (aFrq !== undefined) rec.allFrq = aFrq;
      t7ByModel.set(m, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t6.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (/^Text-Only Models/i.test(raw)) break; // Stop before text-only subset rows.
      if (!raw || isRefRow(raw) || /^(Closed-Source|Open-Source)/i.test(raw)) continue;

      const recall = firstNum(r[1]);
      const analyze = firstNum(r[2]);
      const design = firstNum(r[3]);
      const implement = firstNum(r[4]);
      const overall = firstNum(r[5]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = { ...(t7ByModel.get(raw) ?? {}) };
      if (recall !== undefined) metrics.recall = recall;
      if (analyze !== undefined) metrics.analyze = analyze;
      if (design !== undefined) metrics.design = design;
      if (implement !== undefined) metrics.implement = implement;

      const mapped = MODEL_MAP[raw];
      const row: LeaderboardRow = {
        model: guardSnapshot(mapped?.model ?? raw),
        score: overall,
        metrics,
      };
      if (mapped?.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 17) throw new Error(`quarch: expected 17 multimodal rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
