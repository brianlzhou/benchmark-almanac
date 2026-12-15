import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.1320.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.20728';

export default {
  benchmark: 'jigsaw-puzzles-vlm',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Jigsaw-Puzzles (EMNLP 2025, Table 2), licensed under CC BY 4.0.',
  parts: {
    missing_easy: { name: 'Missing Piece Selection Easy', group: 'Missing Piece Selection', unit: '%', better: 'higher' },
    missing_hard: { name: 'Missing Piece Selection Hard', group: 'Missing Piece Selection', unit: '%', better: 'higher' },
    loc_easy: { name: 'Piece Localization Easy', group: 'Piece Localization', unit: '%', better: 'higher' },
    loc_hard: { name: 'Piece Localization Hard', group: 'Piece Localization', unit: '%', better: 'higher' },
    connection: { name: 'Connection Verification', unit: '%', better: 'higher' },
    anomaly: { name: 'Anomaly Detection', unit: '%', better: 'higher' },
    order: { name: 'Order Restoration', unit: '%', better: 'higher' },
  },
  headline:
    'Overall spatial reasoning accuracy (%) across seven puzzle subtasks in Table 2 of the Jigsaw-Puzzles paper (EMNLP 2025). Higher is better. Undated GPT-4o, GPT-4o-mini, Claude 3.5 Sonnet, Gemini 2.0/2.5, and Grok2-Vision checkpoints are guarded.',
  aliases: {
    'Claude-3.7-Sonnet': 'claude-3-7-sonnet',
    'Kimi-VL-A3B-Instruct': 'kimi-vl-a3b-instruct',
    'Kimi-VL-A3B-Thinking': 'kimi-vl-a3b-thinking',
    'Phi-4-multimodal-instruct': 'phi-4-multimodal',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
    'Aya-Vision-8B': 'aya-vision-8b',
    'Aya-Vision-32B': 'aya-vision-32b',
    'InternVL3-8B': 'internvl3-8b',
    'InternVL3-14B': 'internvl3-14b',
    'InternVL3-38B': 'internvl3-38b',
    'InternVL3-78B': 'internvl3-78b',
    'Mistral-Small-3.1-24B-Instruct': 'mistral-small-3-1',
    'QVQ-72B-Preview': 'qvq-72b-preview',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Random\s*\(p\s*<\s*0\.05\)/i, /Table 2:/i, 8000);
    const parsed = parsePdfRows(sec, {
      minNums: 8,
      maxNums: 8,
      skipRe: /^(?:↑\s*)?Random\b|^Proprietary\b|^Open-source\b/i,
    });
    const rows = parsed.map((r) => {
      const [me, mh, le, lh, conn, anom, ord, overall] = r.nums;
      const model = /^Grok2-Vision$/i.test(r.label) ? 'Grok-2-Vision (snapshot unspecified)' : guardSnapshot(r.label);
      return {
        model,
        score: overall,
        metrics: {
          missing_easy: me,
          missing_hard: mh,
          loc_easy: le,
          loc_hard: lh,
          connection: conn,
          anomaly: anom,
          order: ord,
        },
      };
    });
    if (rows.length < 20) throw new Error(`jigsaw-puzzles-vlm: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
