import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  isRefRow,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.16505';

// Appendix B explicitly states:
// - Gemini Pro 2.5 released on June 17, 2025 (gemini-2-5-pro-jun-2025)
// - GPT-5 released on August 7, 2025 (gpt-5)
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Gemma 3 4B': { model: 'Gemma 3 4B' },
  'LLaVA OV 7B': { model: 'LLaVA-OneVision-7B' },
  'Ovis2 8B': { model: 'Ovis2-8B' },
  'Qwen 2.5 VL 7B': { model: 'Qwen2.5-VL-7B' },
  'InternVL3 8B': { model: 'InternVL3-8B' },
  'InternVL3.5 8B R': { model: 'InternVL3.5-8B', setting: 'Reasoning' },
  'Gemma 3 27B': { model: 'Gemma 3 27B' },
  'Gemma 3 12B': { model: 'Gemma 3 12B' },
  'Qwen 2.5 VL 32B': { model: 'Qwen2.5-VL-32B' },
  'Ovis2 34B': { model: 'Ovis2-34B' },
  'InternVL3 38B': { model: 'InternVL3-38B' },
  'InternVL3.5 38B R': { model: 'InternVL3.5-38B', setting: 'Reasoning' },
  'LLaVA OV 72B': { model: 'LLaVA-OneVision-72B' },
  'Qwen 2.5 VL 72B': { model: 'Qwen2.5-VL-72B' },
  'InternVL3 78B': { model: 'InternVL3-78B' },
  'GLM 4.5V 106B R': { model: 'GLM-4.5V', setting: 'Reasoning' },
  'InternLM XC 2.5 7B': { model: 'InternLM-XComposer2.5-7B' },
  'VILA HD 4K 8B': { model: 'VILA-HD-4K-8B' },
  'GPT-5 (minimal) R': { model: 'GPT-5', setting: 'minimal' },
  'Gemini 2.5 Pro R': { model: 'Gemini 2.5 Pro (Jun 2025)', setting: 'Reasoning' },
  'GPT-5 (high) R': { model: 'GPT-5', setting: 'high' },
};

export default {
  benchmark: 'prismm-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PRISMM-Bench (arXiv:${ARXIV}, CC BY 4.0) HTML Table 1.`,
  headline:
    'Overall accuracy (%) across all 960 PRISMM-Bench scientific paper inconsistency tasks in Table 1, with Ident, Remedy, and Match scores across Focused, Page, and Document contexts in parts.',
  aliases: {
    'Gemini 2.5 Pro (Jun 2025)': 'gemini-2-5-pro-jun-2025',
    'InternLM-XComposer2.5-7B': 'internlm-xcomposer2-5-7b',
    'LLaVA-OneVision-7B': 'llava-onevision-7b',
    'LLaVA-OneVision-72B': 'llava-onevision-72b',
    'GLM-4.5V': 'glm-4-5v',
  },
  parts: {
    focusedIdent: { name: 'Focused Ident', group: 'Focused Context' },
    focusedRemedy: { name: 'Focused Remedy', group: 'Focused Context' },
    focusedMatch: { name: 'Focused Match', group: 'Focused Context' },
    pageIdent: { name: 'Page Ident', group: 'Page Context' },
    pageRemedy: { name: 'Page Remedy', group: 'Page Context' },
    docIdent: { name: 'Document Ident', group: 'Document Context' },
    docRemedy: { name: 'Document Remedy', group: 'Document Context' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table\s*1\b/i.test(x.caption) && /21 diverse LMMs/i.test(x.caption),
    );
    if (!t) throw new Error('prismm-bench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(Small|Medium|Large|Specialized|Proprietary)/i.test(raw)) continue;

      const fIdent = firstNum(r[2]);
      const fRemedy = firstNum(r[3]);
      const fMatch = firstNum(r[4]);
      const pIdent = firstNum(r[5]);
      const pRemedy = firstNum(r[6]);
      const dIdent = firstNum(r[7]);
      const dRemedy = firstNum(r[8]);
      const avg = firstNum(r[9]);
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      if (fIdent !== undefined) metrics.focusedIdent = fIdent;
      if (fRemedy !== undefined) metrics.focusedRemedy = fRemedy;
      if (fMatch !== undefined) metrics.focusedMatch = fMatch;
      if (pIdent !== undefined) metrics.pageIdent = pIdent;
      if (pRemedy !== undefined) metrics.pageRemedy = pRemedy;
      if (dIdent !== undefined) metrics.docIdent = dIdent;
      if (dRemedy !== undefined) metrics.docRemedy = dRemedy;

      const mapped = MODEL_MAP[raw];
      const row: LeaderboardRow = {
        model: mapped?.model ?? raw,
        score: avg,
        metrics,
      };
      if (mapped?.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 21) throw new Error(`prismm-bench: expected 21 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
