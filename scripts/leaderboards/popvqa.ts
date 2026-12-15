import { pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.1411.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2412.14133';

const MODEL_MAP: Record<string, string> = {
  LLaVA7B: 'LLaVA-1.5-7B',
  'LM-CLIP': 'LLaVA-MORE-8B (CLIP)',
  'LM-SigLIP': 'LLaVA-MORE-8B (SigLIP)',
  LLaVA34B: 'LLaVA-1.6-34B',
  'Qwen2-VL': 'Qwen2-VL (size unspecified)',
};

export default {
  benchmark: 'popvqa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from PopVQA (ACL 2025, 2025.acl-long.1411, Table 1), licensed under CC BY 4.0.',
  stats: {
    txt_acc: { name: 'Textual Entity Accuracy', unit: '%', better: 'higher' },
    modality_drop: { name: 'Visual-Textual Accuracy Drop', unit: '%', better: 'lower' },
    identified_entities: { name: 'Recognized Entities', unit: 'count', better: 'higher' },
  },
  headline:
    'Visual entity-knowledge accuracy (Img Acc, scaled from 0..1 to 0..100%) over recognized entities from Table 1 of the PopVQA paper (ACL 2025), paired with textual accuracy (%), cross-modality accuracy drop (percentage points), and recognized entity counts in stats. Higher is better. Exact model identities follow Section 4 (LLaVA-1.5-7B, LLaVA-1.6-34B, LLaVA-MORE-8B CLIP/SigLIP), while Qwen2-VL stays unaliased because its parameter size is not stated.',
  aliases: {
    'LLaVA-1.5-7B': 'llava-v1-5-7b',
    'LLaVA-1.6-34B': 'llava-v1-6-34b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\s+#Identified\s+Img Acc\s+Txt Acc\s+Drop/i, /Table 1:/i, 2000);
    const re = /^\s*(LLaVA7B|LM-CLIP|LM-SigLIP|LLaVA34B|Qwen2-VL)\s+(\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\b/;
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.slice(0, 62).match(re);
      if (!m) continue;
      const model = MODEL_MAP[m[1]];
      if (!model) continue;
      const identified = Number(m[2]);
      const imgAcc = round(Number(m[3]) * 100, 1);
      const txtAcc = round(Number(m[4]) * 100, 1);
      const drop = round(Number(m[5]) * 100, 1);
      rows.push({
        model,
        score: imgAcc,
        metrics: {
          txt_acc: txtAcc,
          modality_drop: drop,
          identified_entities: identified,
        },
      });
    }
    if (rows.length !== 5) throw new Error(`popvqa: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
