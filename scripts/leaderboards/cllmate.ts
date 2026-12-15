import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.886.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.emnlp-main.886/';

function normalizeModel(raw: string): string | null {
  const noCite = raw.replace(/\s*\([^)]*\d{4}[^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  if (/^(?:Expert|Random\s+guess|Majority\s+guess)/i.test(noCite)) return null;
  if (/^Fine-tuned-/i.test(noCite)) {
    const base = noCite.replace(/^Fine-tuned-/i, '').replace(/^Clip$/i, 'CLIP');
    return `${base} +SFT`;
  }
  if (/^GPT-o1$/i.test(noCite)) return 'o1';
  if (/^GPT-o3$/i.test(noCite)) return 'o3';
  if (/^GPT-o4-mini$/i.test(noCite)) return 'o4-mini';
  return guardSnapshot(noCite);
}

export default {
  benchmark: 'cllmate',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from CLLMate (ACL Anthology 2025.emnlp-main.886, Table 2), licensed under CC BY 4.0.',
  parts: {
    phenomenaPrimary: { name: 'Phenomena Primary', group: 'Phenomena', unit: '%', better: 'higher' },
    phenomenaSubordinate: { name: 'Phenomena Subordinate', group: 'Phenomena', unit: '%', better: 'higher' },
    consequencePrimary: { name: 'Consequence Primary', group: 'Consequence', unit: '%', better: 'higher' },
    consequenceSubordinate: { name: 'Consequence Subordinate', group: 'Consequence', unit: '%', better: 'higher' },
  },
  headline:
    'Unweighted mean accuracy (0 to 100 scale) across the four primary and subordinate meteorological phenomena and consequence classification tasks in Table 2 of the CLLMate paper (EMNLP 2025). Higher is better.',
  aliases: {
    'o1': 'o1',
    'o3': 'o3',
    'o4-mini': 'o4-mini',
    'Claude-3.7-Sonnet': 'claude-3-7-sonnet',
    'Janus-Pro-7B': 'janus-pro-7b',
    'InternVL2-8B': 'internvl2-8b',
    'InternVL3-8B': 'internvl3-8b',
    'InternVL3-38B': 'internvl3-38b',
    'InternVL3-78B': 'internvl3-78b',
    'Cambrian-1-8B': 'cambrian-1-8b',
    'LLaVA-1.5-7B': 'llava-v1-5-7b',
    'LLaVA-1.5-13B': 'llava-v1-5-13b',
    'LLaVA-1.6-vicuna-7B': 'llava-v1-6-vicuna-7b',
    'LLaVA-1.6-vicuna-13B': 'llava-v1-6-vicuna-13b',
    'LLaVA-1.6-mistral-7B': 'llava-v1-6-mistral-7b',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Category of\s+Category of\s+Category of\s+Category of/i, /Table 2:/i, 6000);
    const parsed = parsePdfRows(sec, { minNums: 4, maxNums: 4 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const model = normalizeModel(r.label);
      if (!model) continue;
      const [p1, s1, p2, s2] = r.nums;
      rows.push({
        model,
        score: round((p1 + s1 + p2 + s2) / 4, 2),
        metrics: {
          phenomenaPrimary: p1,
          phenomenaSubordinate: s1,
          consequencePrimary: p2,
          consequenceSubordinate: s2,
        },
      });
    }
    if (rows.length !== 32) throw new Error(`cllmate: expected 32 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
