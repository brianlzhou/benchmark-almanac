// Molmo3-Depth-Eval measures point-to-depth estimation across 17 indoor, driving, video, robot, and simulation datasets.
// Reads Table 30 (All column, mean delta_1.25 accuracy over 17 datasets) from the AllenAI Molmo3 technical paper PDF.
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
  benchmark: 'molmo3-depth-eval',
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
    sim: { name: 'Simulation (MolmoSpaces)', unit: '%' },
  },
  async fetch() {
    const paper = await molmo3Paper();
    const block = molmo3Page(paper, 'Table 30 Depth-Eval').split('Table 30 Depth-Eval')[0];
    const parsed = parseMolmo3Table(block, 22);
    const rows: LeaderboardRow[] = parsed.map((r) => ({
      model: r.model,
      score: r.cells[21]!,
      ...(r.setting ? { setting: r.setting } : {}),
      metrics: {
        indoorOutdoor: r.cells[5]!,
        driving: r.cells[10]!,
        egoExo: r.cells[15]!,
        robot: r.cells[19]!,
        sim: r.cells[20]!,
      },
    }));
    return checked(rows, 20);
  },
};

export default board;
