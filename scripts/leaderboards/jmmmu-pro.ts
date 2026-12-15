import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2512.14620';

function mapRow(raw: string): { model: string; setting?: string } {
  const s = cleanLtxCell(raw);
  if (/^Gemini3Pro \(reasoning high\)$/i.test(s)) return { model: 'Gemini 3 Pro', setting: 'reasoning high' };
  if (/^GPT-5\.2 \(reasoning high\)$/i.test(s)) return { model: 'GPT-5.2', setting: 'reasoning high' };
  if (/^Qwen3-VL-8B$/i.test(s)) return { model: 'Qwen3-VL-8B (variant unspecified)' };
  if (/^LLaVA-OV-7B$/i.test(s)) return { model: 'LLaVA-OneVision-7B' };
  return { model: guardSnapshot(s) };
}

export default {
  benchmark: 'jmmmu-pro',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from JMMMU-Pro (arXiv:${ARXIV}, Table 1), under the arXiv.org perpetual non-exclusive license.`,
  parts: {
    cs_pro: { name: 'Culture-Specific (CS Pro)', group: 'Subsets', unit: '%', better: 'higher' },
    ca_pro: { name: 'Culture-Agnostic (CA Pro)', group: 'Subsets', unit: '%', better: 'higher' },
  },
  stats: {
    jmmmu_orig: {
      name: 'Original JMMMU Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Accuracy on the original JMMMU (1,320 items) reported alongside JMMMU-Pro in Table 1.',
    },
  },
  headline:
    'Overall accuracy (%) on JMMMU-Pro (1,320 image-only Japanese multimodal items) in Table 1 of the JMMMU-Pro paper (arXiv:2512.14620), with Culture-Specific (CS Pro) and Culture-Agnostic (CA Pro) subsets in parts and original JMMMU accuracy in stats. Higher is better. Random and Frequent Choice baselines are excluded, and bare Qwen3-VL-8B without Instruct/Thinking specification is guarded.',
  aliases: {
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Phi-4-multimodal': 'phi-4-multimodal',
    'LLaVA-OneVision-7B': 'llava-onevision-7b',
    'InternVL2.5-8B': 'internvl2-5-8b',
    'Gemini 3 Pro': 'gemini-3-pro',
    'GPT-5.2': 'gpt-5-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) =>
        /Table 1\b/i.test(tbl.caption) &&
        tbl.rows.some((r) => /JMMMU-Pro/i.test(r.join(' '))) &&
        tbl.rows.some((r) => /Sarashina2/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('jmmmu-pro: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = cleanLtxCell(r[0] ?? '');
      if (
        !raw ||
        isRefRow(raw) ||
        /^(Random|Random Choice|Frequent Choice|Multilingual Open LMMs|English-centric Open LMMs|Japanese Open LMMs|Closed LMMs)$/i.test(
          raw,
        )
      ) {
        continue;
      }
      const pro = firstNum(r[1]);
      const orig = firstNum(r[2]);
      const csPro = firstNum(r[3]);
      const caPro = firstNum(r[5]);
      if (pro === undefined || orig === undefined || csPro === undefined || caPro === undefined) continue;
      const { model, setting } = mapRow(raw);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: pro,
        metrics: { cs_pro: csPro, ca_pro: caPro, jmmmu_orig: orig },
      });
    }
    if (rows.length !== 14) throw new Error(`jmmmu-pro: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
