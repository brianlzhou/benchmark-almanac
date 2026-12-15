import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://arxiv.org/pdf/2510.27543';
const PAPER_URL = 'https://arxiv.org/abs/2510.27543';

export default {
  benchmark: 'dialectalarabicmmlu',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from DialectalArabicMMLU (arXiv:2510.27543, Table 6).',
  parts: {
    egy: { name: 'Egyptian (EGY)', group: 'Dialect', unit: '%', better: 'higher' },
    ksa: { name: 'Saudi (KSA)', group: 'Dialect', unit: '%', better: 'higher' },
    mag: { name: 'Maghrebi (MAG)', group: 'Dialect', unit: '%', better: 'higher' },
    syr: { name: 'Syrian (SYR)', group: 'Dialect', unit: '%', better: 'higher' },
    uae: { name: 'Emirati (UAE)', group: 'Dialect', unit: '%', better: 'higher' },
    msa: { name: 'Modern Standard Arabic (MSA)', group: 'Reference', unit: '%', better: 'higher' },
    eng: { name: 'English (ENG)', group: 'Reference', unit: '%', better: 'higher' },
  },
  headline:
    'Dialectal Arabic average accuracy (DA Avg %, five-run mean across 32 topics and five Arabic dialects) in Table 6 of the DialectalArabicMMLU paper (arXiv:2510.27543), with per-dialect, MSA, and English accuracy in parts. Higher is better. Average summary row is excluded, and undated Mistral-7B-Instruct and Qwen3-4B-Instruct are guarded.',
  aliases: {
    'gemma-3-12b-it': 'gemma-3-12b',
    'gemma-3-4b-it': 'gemma-3-4b',
    'aya-expanse-8b': 'aya-expanse-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+Size↓\s+EGY\s+KSA\s+MAG\s+SYR\s+UAE\s+DA Avg/i,
      /Table 6:\s*Accuracy scores for the default/i,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z0-9.\-_]+)\s+(\d+\.\d+)\s+((?:\d+\.\d+\s+){7}\d+\.\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (/^Average$/i.test(rawName)) continue;
      const params = Number(m[2]);
      const nums = m[3].trim().split(/\s+/).map(Number);
      if (nums.length !== 8) continue;
      const [egy, ksa, mag, syr, uae, daAvg, msa, eng] = nums;
      const model = /^Qwen3-4B-Instruct$/i.test(rawName)
        ? 'Qwen3-4B-Instruct (snapshot unspecified)'
        : guardSnapshot(rawName);
      rows.push({
        model,
        params,
        score: daAvg,
        metrics: { egy, ksa, mag, syr, uae, msa, eng },
      });
    }
    if (rows.length !== 21) throw new Error(`dialectalarabicmmlu: expected 21 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
