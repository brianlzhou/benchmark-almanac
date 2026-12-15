// Molmo3-RefDet3D-Eval evaluates referring expression 3D bounding box detection on photographic images using LET F1.
// Reads Table 47 (Molmo3-RefDet3D-Eval F1 column across API, specialist, and open VLM models) from the Molmo3 PDF.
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
  benchmark: 'molmo3-refdet3d-eval',
  static: 'paper',
  url: MOLMO3_SITE,
  feed: MOLMO3_FEED,
  terms: MOLMO3_TERMS,
  aliases: MOLMO3_ALIASES,
  async fetch() {
    const paper = await molmo3Paper();
    const block = molmo3Page(paper, 'Table 47 Results on 3D detection').split('Table 47 Results on 3D detection')[0];
    const parsed = parseMolmo3Table(block, 8);
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      if (r.cells[7] === null) continue;
      rows.push({
        model: r.model,
        score: r.cells[7],
        ...(r.setting ? { setting: r.setting } : {}),
      });
    }
    return checked(rows, 14);
  },
};

export default board;
