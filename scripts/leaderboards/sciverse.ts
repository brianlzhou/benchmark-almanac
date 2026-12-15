import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.1010.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2503.10627';

export default {
  benchmark: 'sciverse',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from SciVerse (ACL 2025 Findings, 2025.findings-acl.1010, Table 2), licensed under CC BY 4.0.',
  parts: {
    knowledge_rich: { name: 'Knowledge-Rich', group: 'Version Accuracy', unit: '%', better: 'higher' },
    knowledge_free: { name: 'Knowledge-Free', group: 'Version Accuracy', unit: '%', better: 'higher' },
    knowledge_lite: { name: 'Knowledge-Lite', group: 'Version Accuracy', unit: '%', better: 'higher' },
    vision_rich: { name: 'Vision-Rich', group: 'Version Accuracy', unit: '%', better: 'higher' },
    vision_only: { name: 'Vision-Only', group: 'Version Accuracy', unit: '%', better: 'higher' },
    sci_cot: { name: 'All Sci-CoT', group: 'Sci-CoT Reasoning', unit: '%', better: 'higher' },
    kr_cot: { name: 'Knowledge-Rich Sci-CoT', group: 'Sci-CoT Reasoning', unit: '%', better: 'higher' },
    kf_cot: { name: 'Knowledge-Free Sci-CoT', group: 'Sci-CoT Reasoning', unit: '%', better: 'higher' },
    kl_cot: { name: 'Knowledge-Lite Sci-CoT', group: 'Sci-CoT Reasoning', unit: '%', better: 'higher' },
    vr_cot: { name: 'Vision-Rich Sci-CoT', group: 'Sci-CoT Reasoning', unit: '%', better: 'higher' },
    vo_cot: { name: 'Vision-Only Sci-CoT', group: 'Sci-CoT Reasoning', unit: '%', better: 'higher' },
  },
  headline:
    'Overall final-answer accuracy (All Acc, %) averaged across all five SciVerse problem versions (Knowledge-Rich, Knowledge-Free, Knowledge-Lite, Vision-Rich, and Vision-Only) from Table 2 (ACL 2025 Findings), with per-version accuracies and step-wise Sci-CoT scores in parts. Higher is better. Undated GPT-4o, Claude 3.5 Sonnet, and Gemini 1.5 Pro snapshots are guarded.',
  aliases: {
    'GPT-4V': 'gpt-4v',
    'LLaVA-1.5 (13B)': 'llava-v1-5-13b',
    'LLaVA-NeXT (8B)': 'llama3-llava-next-8b',
    'InternLM-XC2. (7B)': 'internlm-xcomposer2-vl-7b',
    'InternVL-1.5 (26B)': 'internvl-chat-v1-5',
    'InternVL-2 (8B)': 'internvl2-8b',
    'Qwen2-VL (7B)': 'qwen2-vl-7b-instruct',
    'LLaVA-OneVision (7B)': 'llava-onevision-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Knowledge-rich\s+Knowledge-free\s+Knowledge-lite/i, /Table 2:/i, 6000);
    const parsed = parsePdfRows(sec, {
      minNums: 22,
      maxNums: 22,
      skipRe: /^Random\b/i,
    });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const model = guardSnapshot(r.label);
      const [
        allAcc, allCot,
        krAcc, krCot, , ,
        kfAcc, kfCot, , ,
        klAcc, klCot, , ,
        vrAcc, vrCot, , ,
        voAcc, voCot,
      ] = r.nums;
      rows.push({
        model,
        score: allAcc,
        metrics: {
          knowledge_rich: krAcc,
          knowledge_free: kfAcc,
          knowledge_lite: klAcc,
          vision_rich: vrAcc,
          vision_only: voAcc,
          sci_cot: allCot,
          kr_cot: krCot,
          kf_cot: kfCot,
          kl_cot: klCot,
          vr_cot: vrCot,
          vo_cot: voCot,
        },
      });
    }
    if (rows.length !== 16) throw new Error(`sciverse: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
