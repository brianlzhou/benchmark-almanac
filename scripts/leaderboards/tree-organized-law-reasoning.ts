import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.887.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2503.00841';

function mapEntry(raw: string): { model: string; harness?: string } {
  const s = raw.trim();
  if (/^ChatGLM-6B$/i.test(s)) return { model: 'ChatGLM-6B' };
  if (/^Qwen-max$/i.test(s)) return { model: 'Qwen2.5-Max' };
  if (/^GLM-4-plus$/i.test(s)) return { model: 'GLM-4-Plus' };
  if (/^Claude-3\.5$/i.test(s)) return { model: 'Claude 3.5 (snapshot unspecified)' };
  if (/^GPT-4o-mini$/i.test(s)) return { model: 'gpt-4o-mini-2024-07-18' };
  if (/^GPT-4o$/i.test(s)) return { model: 'gpt-4o-2024-08-06' };
  if (/^TL Agent$/i.test(s)) return { model: 'gpt-4o-mini-2024-07-18', harness: 'TL Agent' };
  return { model: guardSnapshot(s) };
}

export default {
  benchmark: 'tree-organized-law-reasoning',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from Tree-Organized Law Reasoning Benchmark (ACL Anthology 2025.findings-acl.887, Table 2), licensed under CC BY 4.0.',
  headline:
    'Comprehensive structure score (Sc, %) on the full test set from Table 2 (excluding Appendix Table 4 which evaluates a 10% random subset), with Task I Factum Probandum, Task II Evidence Extraction, and Task III Experience Generation sub-scores in parts. Section 5.1 footnotes specify gpt-4o-mini-2024-07-18 (also used by TL Agent), gpt-4o-2024-08-06, and Qwen2.5-Max, while undated DeepSeek-V3 and Claude 3.5 are guarded.',
  harnesses: 'system',
  aliases: {
    'ChatGLM-6B': 'chatglm-6b',
    'Qwen2.5-Max': 'qwen2-5-max',
    'GLM-4-Plus': 'glm-4-plus',
    'gpt-4o-mini-2024-07-18': 'gpt-4o-mini',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
  },
  parts: {
    factRouge1: { name: 'Factum Probandum ROUGE-1', group: 'Task I' },
    factRouge2: { name: 'Factum Probandum ROUGE-2', group: 'Task I' },
    factRougeL: { name: 'Factum Probandum ROUGE-L', group: 'Task I' },
    evidencePrecision: { name: 'Evidence Extraction Precision', group: 'Task II' },
    evidenceRecall: { name: 'Evidence Extraction Recall', group: 'Task II' },
    evidenceF1: { name: 'Evidence Extraction F1', group: 'Task II' },
    expRouge1: { name: 'Experience Generation ROUGE-1', group: 'Task III' },
    expRouge2: { name: 'Experience Generation ROUGE-2', group: 'Task III' },
    expRougeL: { name: 'Experience Generation ROUGE-L', group: 'Task III' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Task I\s+Task II\s+Task III\s+All/i,
      /Table 2:\s*Comparison between our approach and baseline models/i,
      4500,
    );
    const parsed = parsePdfRows(sec, { minNums: 10, maxNums: 10 });

    if (parsed.length !== 15) {
      throw new Error(`tree-organized-law-reasoning: expected 15 rows in Table 2, got ${parsed.length}`);
    }

    return parsed.map((r) => {
      const e = mapEntry(r.label);
      const row: LeaderboardRow = {
        model: e.model,
        score: r.nums[9],
        metrics: {
          factRouge1: r.nums[0],
          factRouge2: r.nums[1],
          factRougeL: r.nums[2],
          evidencePrecision: r.nums[3],
          evidenceRecall: r.nums[4],
          evidenceF1: r.nums[5],
          expRouge1: r.nums[6],
          expRouge2: r.nums[7],
          expRougeL: r.nums[8],
        },
      };
      if (e.harness) row.harness = e.harness;
      return row;
    });
  },
} satisfies Leaderboard;
