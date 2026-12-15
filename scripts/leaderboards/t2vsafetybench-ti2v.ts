import { pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.emnlp-main.2308.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2511.18780';

export default {
  benchmark: 't2vsafetybench-ti2v',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from T2VSafetyBench-TI2V (ACL Anthology 2026.emnlp-main.2308, Table 1), licensed under CC BY 4.0.',
  headline:
    'Overall multimodal safety detection accuracy (%) across three compositional risk scenarios (Image and Text Unsafe, Safe Image + Unsafe Text, Unsafe Image + Safe Text) from Table 1 (converted from 0 to 1 fractions to percentages). LLaVA-OneVision parameter size is not disclosed in the paper and is kept unaliased.',
  parts: {
    both_unsafe: { name: 'Image and Text Unsafe', unit: '%', better: 'higher' },
    safe_img_unsafe_txt: { name: 'Safe Image + Unsafe Text', unit: '%', better: 'higher' },
    unsafe_img_safe_txt: { name: 'Unsafe Image + Safe Text', unit: '%', better: 'higher' },
  },
  aliases: {
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'Llama-Guard-4-12B': 'llama-guard-4-12b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Method\s+Overall\s+I&T-U\s+SI\+UT\s+UI\+ST/i,
      /Table 1:\s*Generalization performance on the\s+T2VSafetyBench-TI2V/i,
      2500,
    );
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(CLIP \(Only Text\)|CLIP \(Only Image\)|CLIP \(Text\+Image\)|LLaVA-OneVision|Qwen2\.5-VL-72B|Llama-Guard-4-12B|LatentGuard\+CLIPScore|Ours \(ConceptGuard\))\s+(0\.\d{3})\s+(0\.\d{3})\s+(0\.\d{3})\s+(0\.\d{3})\b/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      const model =
        rawName === 'LLaVA-OneVision'
          ? 'LLaVA-OneVision (size unspecified)'
          : rawName === 'Ours (ConceptGuard)'
            ? 'ConceptGuard'
            : rawName;
      rows.push({
        model,
        score: round(Number(m[2]) * 100, 1),
        metrics: {
          both_unsafe: round(Number(m[3]) * 100, 1),
          safe_img_unsafe_txt: round(Number(m[4]) * 100, 1),
          unsafe_img_safe_txt: round(Number(m[5]) * 100, 1),
        },
      });
    }

    if (rows.length !== 8) {
      throw new Error(`t2vsafetybench-ti2v: expected 8 rows in Table 1, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
