import { pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.naacl-long.112.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2309.08591';

function mapModel(raw: string): string {
  const s = raw.trim();
  if (/^BLOOMZ 3B$/i.test(s)) return 'BLOOMZ-3B';
  if (/^BLOOMZ 7\.1B$/i.test(s)) return 'BLOOMZ-7B1';
  if (/^mT0-XL/i.test(s)) return 'mT0-XL';
  if (/^mT0-XXL/i.test(s)) return 'mT0-XXL';
  if (/^LLaMA-2 13B$/i.test(s)) return 'LLaMA-2-13B';
  return s;
}

export default {
  benchmark: 'maps-proverbs',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MAPS (NAACL 2024, Table 3), licensed under CC BY 4.0.',
  parts: {
    nonFigurative: { name: 'Non-Figurative Average', group: 'Usage Type', unit: '%', better: 'higher' },
    figurative: { name: 'Figurative Average', group: 'Usage Type', unit: '%', better: 'higher' },
    english: { name: 'English', group: 'Language', unit: '%', better: 'higher' },
    chinese: { name: 'Chinese', group: 'Language', unit: '%', better: 'higher' },
    indonesian: { name: 'Indonesian', group: 'Language', unit: '%', better: 'higher' },
    german: { name: 'German', group: 'Language', unit: '%', better: 'higher' },
    russian: { name: 'Russian', group: 'Language', unit: '%', better: 'higher' },
    bengali: { name: 'Bengali', group: 'Language', unit: '%', better: 'higher' },
  },
  headline:
    'Mean zero-shot accuracy (%) averaged across all six languages (English, Chinese, Indonesian, German, Russian, and Bengali) and both non-figurative and figurative proverb splits in Table 3 of the MAPS paper (NAACL 2024). Higher is better.',
  aliases: {
    'BLOOMZ-7B1': 'bloomz-7b1',
    'mT0-XL': 'mt0-xl',
    'mT0-XXL': 'mt0-xxl',
    'LLaMA-2-13B': 'llama-2-13b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+Non-Figurative \/ Figurative/i,
      /Table 3:\s*Zero-shot accuracy of non-figurative and figurative proverbs/i,
      2000,
    );

    const pairRe = /(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/g;
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const pairs = [...line.matchAll(pairRe)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
      if (pairs.length !== 6) continue;
      const firstMatch = line.search(pairRe);
      const label = line.slice(0, firstMatch).trim();
      if (!label) continue;
      const nonFigs = pairs.map((p) => p[0]);
      const figs = pairs.map((p) => p[1]);
      const langAvg = (i: number) => round((pairs[i][0] + pairs[i][1]) / 2, 2);
      const nonFigAvg = round(nonFigs.reduce((a, b) => a + b, 0) / 6, 2);
      const figAvg = round(figs.reduce((a, b) => a + b, 0) / 6, 2);
      rows.push({
        model: mapModel(label),
        score: round((nonFigAvg + figAvg) / 2, 2),
        metrics: {
          nonFigurative: nonFigAvg,
          figurative: figAvg,
          english: langAvg(0),
          chinese: langAvg(1),
          indonesian: langAvg(2),
          german: langAvg(3),
          russian: langAvg(4),
          bengali: langAvg(5),
        },
      });
    }

    if (rows.length !== 5) throw new Error(`maps-proverbs: expected 5 rows in Table 3, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
