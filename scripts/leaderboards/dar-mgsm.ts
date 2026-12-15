import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://arxiv.org/pdf/2610.28607';
const PAPER_URL = 'https://arxiv.org/abs/2610.28607';

export default {
  benchmark: 'dar-mgsm',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from DAR-MGSM (arXiv:2610.28607, Table 3).',
  parts: {
    translatedAvg: { name: 'Translated Average', group: 'Variant', unit: '%', better: 'higher' },
    msaLocalized: { name: 'MSA (Localized)', group: 'Dialect', unit: '%', better: 'higher' },
    egyLocalized: { name: 'Egyptian (Localized)', group: 'Dialect', unit: '%', better: 'higher' },
    jorLocalized: { name: 'Jordanian (Localized)', group: 'Dialect', unit: '%', better: 'higher' },
    ksaLocalized: { name: 'Saudi (Localized)', group: 'Dialect', unit: '%', better: 'higher' },
    morLocalized: { name: 'Moroccan (Localized)', group: 'Dialect', unit: '%', better: 'higher' },
    uaeLocalized: { name: 'Emirati (Localized)', group: 'Dialect', unit: '%', better: 'higher' },
  },
  headline:
    'Average math word problem accuracy (%) on culturally localized (L) problems across Modern Standard Arabic and five Arabic dialects in Table 3 of the DAR-MGSM paper (arXiv:2610.28607), with translated (T) average and per-dialect localized accuracy in parts. Higher is better.',
  aliases: {
    'GPT-5.4': 'gpt-5-4',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /MSA\s+EGY\s+JOR\s+KSA\s+MOR\s+UAE\s+Average/i,
      /Table 3:\s*Accuracy \(%\) of 11 models/i,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z0-9.\-_]+)\s+((?:\d+\.\d+\s+){13}\d+\.\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (/^Average$/i.test(rawName)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 14) continue;
      const [, msaL, , egyL, , jorL, , ksaL, , morL, , uaeL, avgT, avgL] = nums;
      const model = /^c4ai-r7b$/i.test(rawName) ? 'command-r7b-arabic-02-2025' : guardSnapshot(rawName);
      rows.push({
        model,
        score: avgL,
        metrics: {
          translatedAvg: avgT,
          msaLocalized: msaL,
          egyLocalized: egyL,
          jorLocalized: jorL,
          ksaLocalized: ksaL,
          morLocalized: morL,
          uaeLocalized: uaeL,
        },
      });
    }
    if (rows.length !== 11) throw new Error(`dar-mgsm: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
