// Molmo3-Distance-Eval evaluates 3D point-to-point distance estimation across 1,440 questions on 16 real depth datasets.
// Reads Table 32 (Distance-Eval delta_1.25 headline plus AbsRel and Sim Distance-Eval metrics) from the Molmo3 PDF.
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
  benchmark: 'molmo3-distance-eval',
  static: 'paper',
  url: MOLMO3_SITE,
  feed: MOLMO3_FEED,
  terms: MOLMO3_TERMS,
  aliases: MOLMO3_ALIASES,
  stats: {
    absRel: { name: 'AbsRel (Real)', unit: 'score', better: 'lower' },
    simDelta125: { name: 'Sim Distance-Eval delta 1.25', unit: '%', better: 'higher' },
    simAbsRel: { name: 'AbsRel (Sim)', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const paper = await molmo3Paper();
    const block = molmo3Page(paper, 'Table 32 Distance-Eval').split('Table 32 Distance-Eval')[0];
    const parsed = parseMolmo3Table(block, 4);
    const rows: LeaderboardRow[] = parsed.map((r) => ({
      model: r.model,
      score: r.cells[0]!,
      ...(r.setting ? { setting: r.setting } : {}),
      metrics: {
        absRel: r.cells[1]!,
        simDelta125: r.cells[2]!,
        simAbsRel: r.cells[3]!,
      },
    }));
    return checked(rows, 19);
  },
};

export default board;
