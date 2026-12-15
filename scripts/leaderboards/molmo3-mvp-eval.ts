// Molmo3-MVP-Eval measures multi-view point correspondence and visibility with a 3D distance check across 2 to 6 views.
// Reads Table 36 (3D MVP-Eval Localized J per source headline plus 2D MVP-Eval part and AJ stats) from the Molmo3 PDF.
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
  benchmark: 'molmo3-mvp-eval',
  static: 'paper',
  url: MOLMO3_SITE,
  feed: MOLMO3_FEED,
  terms: MOLMO3_TERMS,
  aliases: MOLMO3_ALIASES,
  parts: {
    mvp2d: { name: '2D MVP-Eval (Loc. J per source)', unit: 'score' },
  },
  stats: {
    aj3d: { name: '3D MVP-Eval AJ (per source)', unit: 'score', better: 'higher' },
    lj3dPooled: { name: '3D MVP-Eval Loc. J (pooled)', unit: 'score', better: 'higher' },
    aj2d: { name: '2D MVP-Eval AJ (per source)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const paper = await molmo3Paper();
    const block = molmo3Page(paper, 'Table 36 Multi-view pointing').split('Table 36 Multi-view pointing')[0];
    const parsed = parseMolmo3Table(block, 15);
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      if (r.cells[12] === null) continue;
      rows.push({
        model: r.model,
        score: r.cells[12],
        ...(r.setting ? { setting: r.setting } : {}),
        metrics: {
          mvp2d: r.cells[8]!,
          aj3d: r.cells[10]!,
          lj3dPooled: r.cells[11]!,
          aj2d: r.cells[6]!,
        },
      });
    }
    return checked(rows, 20);
  },
};

export default board;
