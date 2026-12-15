// RefDepth-Eval evaluates referring expression localization combined with metric depth estimation across 15 datasets.
// Reads Table 31 (All F1 headline plus domain averages, XY F1, and conditional depth accuracy) from the Molmo3 PDF.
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
  benchmark: 'refdepth-eval',
  static: 'paper',
  url: MOLMO3_SITE,
  feed: MOLMO3_FEED,
  terms: MOLMO3_TERMS,
  aliases: MOLMO3_ALIASES,
  parts: {
    indoorOutdoor: { name: 'Indoor & Outdoor Avg', unit: '%' },
    driving: { name: 'Driving Avg', unit: '%' },
    egoExo: { name: 'Ego & Exo Avg', unit: '%' },
    robot: { name: 'Robot Avg', unit: '%' },
  },
  stats: {
    xyF1: { name: 'XY Pointing F1', unit: '%', better: 'higher' },
    depthGivenXy: { name: 'Depth within 1.25x given XY', unit: '%', better: 'higher' },
  },
  async fetch() {
    const paper = await molmo3Paper();
    const block = molmo3Page(paper, 'Table 31 RefDepth-Eval').split('Table 31 RefDepth-Eval')[0];
    const parsed = parseMolmo3Table(block, 22);
    const rows: LeaderboardRow[] = parsed.map((r) => ({
      model: r.model,
      score: r.cells[19]!,
      ...(r.setting ? { setting: r.setting } : {}),
      metrics: {
        indoorOutdoor: r.cells[5]!,
        driving: r.cells[10]!,
        egoExo: r.cells[15]!,
        robot: r.cells[18]!,
        xyF1: r.cells[20]!,
        depthGivenXy: r.cells[21]!,
      },
    }));
    return checked(rows, 19);
  },
};

export default board;
