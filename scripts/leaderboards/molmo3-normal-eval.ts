// Molmo3-Normal-Eval measures surface normal prediction at marked image points by share within 11.25 degrees.
// Reads Table 34(a) (Points answerable <11.25 headline plus wider thresholds and angular errors) from the Molmo3 PDF.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import {
  MOLMO3_ALIASES,
  MOLMO3_FEED,
  MOLMO3_SITE,
  MOLMO3_TERMS,
  molmo3Page,
  molmo3Paper,
  parseMolmo3Table,
} from '../lib/boards/pb-na-molmo3.ts';

const board: Leaderboard = {
  benchmark: 'molmo3-normal-eval',
  static: 'paper',
  url: MOLMO3_SITE,
  feed: MOLMO3_FEED,
  terms: MOLMO3_TERMS,
  aliases: MOLMO3_ALIASES,
  stats: {
    within225: { name: 'Answerable within 22.5 deg', unit: '%', better: 'higher' },
    within30: { name: 'Answerable within 30 deg', unit: '%', better: 'higher' },
    medianErr: { name: 'Median angular error (deg)', unit: 'score', better: 'lower' },
    meanErr: { name: 'Mean angular error (deg)', unit: 'score', better: 'lower' },
    totalWithin1125: { name: 'All points within 11.25 deg', unit: '%', better: 'higher' },
  },
  async fetch() {
    const paper = await molmo3Paper();
    const page = molmo3Page(paper, 'Table 34 Surface normal pointing');
    const block = page.split('(a) Surface-normal pointing')[1]?.split('(b) Standard benchmarks')[0];
    if (!block) throw new Error('Molmo3 Table 34(a) missing');
    const parsed = parseMolmo3Table(block, 13);
    const rows: LeaderboardRow[] = parsed.map((r) => ({
      model: r.model,
      score: r.cells[9]!,
      ...(r.setting ? { setting: r.setting } : {}),
      metrics: {
        within225: r.cells[10]!,
        within30: r.cells[11]!,
        medianErr: r.cells[7]!,
        meanErr: r.cells[8]!,
        totalWithin1125: r.cells[2]!,
      },
    }));
    return checked(rows, 22);
  },
};

export default board;
