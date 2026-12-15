import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.1248.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2506.10415';

// Exact snapshots & Base vs Instruct separation per Section 4.1 (line 297: GPT-4o [2024-11-20]) and Table 13
function mapModel(raw: string): string {
  const s = raw.trim();
  if (/^GPT-4o$/i.test(s)) return 'gpt-4o-2024-11-20';
  if (/^Qwen2-VL-(2B|7B|72B)$/i.test(s)) return `${s} (Base)`;
  return guardSnapshot(s);
}

export default {
  benchmark: 'tempvs',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from TempVS (ACL 2025 Findings, 2025.findings-acl.1248, Appendix Tables 14, 15, and 16), licensed under CC BY 4.0.',
  parts: {
    mt1_2event: { name: 'Two-Event Relation (MT1)', group: 'Main Test', unit: '%' },
    mt1_3event: { name: 'Three-Event Relation (MT1)', group: 'Main Test', unit: '%' },
    mt2_event: { name: 'Sentence Ordering Events (MT2)', group: 'Main Test', unit: '%' },
    mt2_caption: { name: 'Sentence Ordering Captions (MT2)', group: 'Main Test', unit: '%' },
    mt3_event: { name: 'Image Ordering Events (MT3)', group: 'Main Test', unit: '%' },
    mt3_caption: { name: 'Image Ordering Captions (MT3)', group: 'Main Test', unit: '%' },
    gt1_2event: { name: 'Two-Event Strict Grounding', group: 'Strict Grounding', unit: '%' },
    gt1_3event: { name: 'Three-Event Strict Grounding', group: 'Strict Grounding', unit: '%' },
    gt2_event: { name: 'Sentence Ordering Events Grounding', group: 'Strict Grounding', unit: '%' },
    gt2_caption: { name: 'Sentence Ordering Captions Grounding', group: 'Strict Grounding', unit: '%' },
  },
  headline:
    'Mean Main Test (MT) accuracy (%) averaged across all six TempVS temporal reasoning subtasks (MT1 two-event and three-event relation inference, MT2 sentence ordering with events and captions, and MT3 image ordering with events and captions) for all 38 MLLMs from Appendix Tables 14, 15, and 16 (ACL 2025 Findings), converted from 0 to 1 proportions to percentages. Section 4.1 specifies GPT-4o 2024-11-20.',
  aliases: {
    'gpt-4o-2024-11-20': 'gpt-4o-nov-2024',
    'InternVL2_5-1B': 'internvl2-5-1b',
    'InternVL2_5-1B-MPO': 'internvl2-5-1b-mpo',
    'InternVL2_5-8B': 'internvl2-5-8b',
    'InternVL2_5-8B-MPO': 'internvl2-5-8b-mpo',
    'InternVL2_5-26B': 'internvl2-5-26b',
    'InternVL2_5-26B-MPO': 'internvl2-5-26b-mpo',
    'InternVL2_5-78B': 'internvl2-5-78b',
    'InternVL2_5-78B-MPO': 'internvl2-5-78b-mpo',
    'llava-interleave-qwen-7b-hf': 'llava-next-interleave-qwen-7b',
    'llava-interleave-qwen-7b-dpo-hf': 'llava-next-interleave-qwen-7b-dpo',
    'llava-onevision-qwen2-0.5b-ov': 'llava-onevision-0-5b',
    'llava-onevision-qwen2-0.5b-si': 'llava-onevision-0-5b-si',
    'llava-onevision-qwen2-7b-ov': 'llava-onevision-7b',
    'llava-onevision-qwen2-7b-si': 'llava-onevision-7b-si',
    'llava-onevision-qwen2-72b-ov-sft': 'llava-onevision-72b',
    'Phi-3-vision-128k-instruct': 'phi-3-vision-128k-instruct',
    'Phi-3.5-vision-instruct': 'phi-3-5-vision-instruct',
    'Qwen2-VL-2B-Instruct': 'qwen2-vl-2b-instruct',
    'Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
    'Qwen2-VL-72B-Instruct': 'qwen2-vl-72b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec14 = sliceBetween(
      text,
      /D\.2\s+Evaluation Results of 38 MLLMs[\s\S]{0,1500}Two-event Relation Inference/i,
      /Table 14:\s*Full results for MT1/i,
      8000,
    );
    const sec15 = sliceBetween(
      text,
      /Table 14:\s*Full results for MT1[\s\S]{0,600}deepseek-vl2-tiny/i,
      /Table 15:\s*Full results for MT2/i,
      7000,
    );
    const sec16 = sliceBetween(
      text,
      /Ordering Images \(events\)\s+Ordering Images \(captions\)/i,
      /Table 16:\s*Full results for MT3/i,
      6000,
    );

    const t14 = new Map(
      parsePdfRows(sec14, { minNums: 6, maxNums: 8, skipRe: /^(?:Two-event|GT)/i }).map((r) => [r.label, r.nums]),
    );
    const t15 = new Map(
      parsePdfRows(sec15, { minNums: 6, maxNums: 8, skipRe: /^(?:Sentence|GT)/i }).map((r) => [r.label, r.nums]),
    );
    const t16 = new Map(
      parsePdfRows(sec16, { minNums: 2, maxNums: 4, skipRe: /^(?:Ordering|MT)/i }).map((r) => [r.label, r.nums]),
    );

    const rows: LeaderboardRow[] = [];
    for (const [label, r14] of t14.entries()) {
      const r15 = t15.get(label);
      const r16 = t16.get(label);
      if (!r15 || !r16) throw new Error(`tempvs: missing MT2/MT3 row for ${label}`);
      const pct = (v: number) => round(v * 100, 2);
      const mt1_2 = pct(r14[2]);
      const mt1_3 = pct(r14[6]);
      const mt2_e = pct(r15[2]);
      const mt2_c = pct(r15[6]);
      const mt3_e = pct(r16[0]);
      const mt3_c = pct(r16[2]);
      const score = round((mt1_2 + mt1_3 + mt2_e + mt2_c + mt3_e + mt3_c) / 6, 2);
      rows.push({
        model: mapModel(label),
        score,
        metrics: {
          mt1_2event: mt1_2,
          mt1_3event: mt1_3,
          mt2_event: mt2_e,
          mt2_caption: mt2_c,
          mt3_event: mt3_e,
          mt3_caption: mt3_c,
          gt1_2event: pct(r14[1]),
          gt1_3event: pct(r14[5]),
          gt2_event: pct(r15[1]),
          gt2_caption: pct(r15[5]),
        },
      });
    }
    if (rows.length !== 38) throw new Error(`tempvs: expected 38 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
