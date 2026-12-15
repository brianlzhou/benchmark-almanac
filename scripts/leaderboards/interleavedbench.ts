import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.emnlp-main.1228.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2406.14643';

export default {
  benchmark: 'interleavedbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from InterleavedBench (EMNLP 2024, Table 2), licensed under CC BY 4.0.',
  parts: {
    text_quality: { name: 'Text Quality', unit: 'score', better: 'higher' },
    perceptual_quality: { name: 'Perceptual Quality', unit: 'score', better: 'higher' },
    image_coherence: { name: 'Image Coherence', unit: 'score', better: 'higher' },
    tic: { name: 'Text-Image Coherence', unit: 'score', better: 'higher' },
    helpfulness: { name: 'Helpfulness', unit: 'score', better: 'higher' },
  },
  headline:
    'Average InterleavedEval automatic evaluation score (1 to 5 scale) across five interleaved text-and-image generation aspects in Table 2 of the InterleavedBench paper (EMNLP 2024). Higher is better. The EMU-2 (Gold Text) oracle baseline is excluded. Pipeline systems are recorded as model blends with undated Gemini 1.5 and GPT-4o checkpoints guarded.',
  aliases: {
    'EMU-2': 'emu2',
    SDXL: 'sdxl',
    'DALL-E 3': 'dall-e-3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\s+Text Quality\s+Perceptual Quality/i, /Table 2:/i, 2000);
    const parsed = parsePdfRows(sec, { minNums: 6, maxNums: 6, skipRe: /Gold Text/i });
    const rows: LeaderboardRow[] = parsed.map((r) => {
      const [tq, pq, ic, tic, help, avg] = r.nums;
      const metrics = {
        text_quality: tq,
        perceptual_quality: pq,
        image_coherence: ic,
        tic,
        helpfulness: help,
      };
      if (/Gemini1\.5\s*\+\s*SDXL/i.test(r.label)) {
        return {
          model: 'Gemini 1.5 + SDXL',
          models: ['Gemini 1.5 (snapshot unspecified)', 'SDXL'],
          score: avg,
          metrics,
        };
      }
      if (/GPT-4o\s*\+\s*DALL/i.test(r.label)) {
        return {
          model: 'GPT-4o + DALL-E 3',
          models: ['GPT-4o (snapshot unspecified)', 'DALL-E 3'],
          score: avg,
          metrics,
        };
      }
      return { model: r.label, score: avg, metrics };
    });
    if (rows.length !== 5) throw new Error(`interleavedbench: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
