import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1879.pdf';

const MODEL_MAP: Record<string, string> = {
  'InstructBLIP-7B': 'InstructBLIP-7B',
  'Llama-3.2-11B-Vision': 'Llama-3.2-11B-Vision-Instruct',
  'MiniCPM-V-2.6-8B': 'MiniCPM-V 2.6',
  'Llava-v1.6-7B': 'LLaVA-1.6-7B (backbone unspecified)',
  'DeepSeek-VL-7B': 'DeepSeek-VL-7B-Chat',
  'Phi-3.5-Vision': 'Phi-3.5-Vision-Instruct',
  'Janus-Pro-7B': 'Janus-Pro-7B',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'InternVL3-8B': 'InternVL3-8B',
  'mPLUG-Owl3-7B': 'mPLUG-Owl3-7B (snapshot unspecified)',
};

const board: Leaderboard = {
  benchmark: 'mirrorqa',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1879/',
  feed: FEED,
  terms: 'Table 2 from the MirrorQA ACL 2026 paper (2026.acl-long.1879, ACL Anthology, CC BY 4.0).',
  headline: 'Classification accuracy (%) on the full MirrorQA test set from Table 2 across open-source MLLMs (zero-shot Base and separate LoRA fine-tuned checkpoints, excluding the 500-sample closed-source subset).',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    f1: { name: 'F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Open-source MLLMs/, /Closed-source MLLMs/, 2500);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+Base\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+LoRA\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const baseModel = MODEL_MAP[raw] ?? guardSnapshot(raw);
      rows.push({
        model: baseModel,
        score: round(Number(m[5]), 2),
        metrics: {
          precision: round(Number(m[2]), 2),
          recall: round(Number(m[3]), 2),
          f1: round(Number(m[4]), 2),
        },
      });
      rows.push({
        model: `${raw} (MirrorQA LoRA)`,
        score: round(Number(m[9]), 2),
        metrics: {
          precision: round(Number(m[6]), 2),
          recall: round(Number(m[7]), 2),
          f1: round(Number(m[8]), 2),
        },
      });
    }

    if (rows.length < 20) throw new Error(`mirrorqa: expected 20 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
