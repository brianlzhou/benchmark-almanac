// RefNorm-Eval tests referring surface localization combined with surface normal orientation within 11.25 degrees.
// Reads Table 35 (End-to-end <11.25 headline plus <22.5 and grounding F1) from the AllenAI Molmo3 technical paper PDF.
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
  benchmark: 'refnorm-eval',
  static: 'paper',
  url: MOLMO3_SITE,
  feed: MOLMO3_FEED,
  terms: MOLMO3_TERMS,
  aliases: MOLMO3_ALIASES,
  stats: {
    within225: { name: 'End-to-end within 22.5 deg', unit: '%', better: 'higher' },
    groundingF1: { name: 'Grounding F1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const paper = await molmo3Paper();
    const block = molmo3Page(paper, 'Table 35 Molmo3-RefNormal-Eval').split('Table 35 Molmo3-RefNormal-Eval')[0];
    const parsed = parseMolmo3Table(block, 3);
    const rows: LeaderboardRow[] = parsed.map((r) => ({
      model: r.model,
      score: r.cells[0]!,
      ...(r.setting ? { setting: r.setting } : {}),
      metrics: {
        within225: r.cells[1]!,
        groundingF1: r.cells[2]!,
      },
    }));
    return checked(rows, 14);
  },
};

export default board;
