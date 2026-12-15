import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.130.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.18105';

export default {
  benchmark: 'orion-deep-search',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ORION (EMNLP 2025 Findings, Table 2), licensed under CC BY 4.0.',
  harnesses: 'system',
  parts: {
    orion_en: { name: 'ORION English', unit: '%', better: 'higher' },
    orion_zh: { name: 'ORION Chinese', unit: '%', better: 'higher' },
  },
  headline:
    'ORION Pass@1 accuracy (%) across English and Chinese deep web-search questions in Table 2 of the ManuSearch paper (EMNLP 2025 Findings). Higher is better. Direct reasoning models, closed-source search systems, and ManuSearch open-source agents with non-missing ORION scores are included. Undated GPT-4o and DeepSeek-V3 checkpoints are guarded.',
  aliases: {
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'QwQ-32B': 'qwq-32b',
    'DeepSeek-R1': 'deepseek-r1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Direct Reasoning \(w\/o Retrieval\)/i, /Table 2:/i, 6000).replace(/\*/g, '');
    const parsed = parsePdfRows(sec, { minNums: 4, maxNums: 8 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      if (r.nums.length < 4) continue;
      const [, en, zh, avg] = r.nums;
      if (!Number.isFinite(en) || !Number.isFinite(zh) || !Number.isFinite(avg)) continue;
      const name = r.label.replace(/\s*\(Ours\)\s*$/i, '').trim();
      if (/^ManuSearch-QwQ-QwQ$/i.test(name)) {
        rows.push({
          model: 'QwQ-32B',
          harness: 'ManuSearch',
          score: avg,
          metrics: { orion_en: en, orion_zh: zh },
        });
      } else if (/^ManuSearch-R1-V3$/i.test(name)) {
        rows.push({
          model: 'DeepSeek-R1 + DeepSeek-V3',
          models: ['DeepSeek-R1', 'DeepSeek-V3 (snapshot unspecified)'],
          harness: 'ManuSearch',
          score: avg,
          metrics: { orion_en: en, orion_zh: zh },
        });
      } else if (/^(?:Qwen2\.5-32B-Instruct|QwQ-32B|DeepSeek-R1|GPT-4o)$/i.test(name)) {
        rows.push({
          model: guardSnapshot(name),
          score: avg,
          metrics: { orion_en: en, orion_zh: zh },
        });
      } else {
        rows.push({
          model: /^GPT-4o Search Preview$/i.test(name) ? 'GPT-4o Search Preview (snapshot unspecified)' : guardSnapshot(name),
          score: avg,
          metrics: { orion_en: en, orion_zh: zh },
        });
      }
    }
    if (rows.length < 8) throw new Error(`orion-deep-search: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
