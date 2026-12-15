// The source reports no combined cross-task average. The headline is the unweighted mean of Task 1 (Tangram) and Task 2 (Wooden Puzzle) overall accuracy, computed by this importer.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, fetchFirstOk, firstNum, guardSnapshot, isRefRow, parseMdTables, round } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'spatial-amsan',
  static: 'paper',
  url: 'https://github.com/Blanchard-lab/SpatialAmsan',
  feed: 'https://raw.githubusercontent.com/Blanchard-lab/SpatialAmsan/main/README.md',
  terms: 'Evaluation tables from the official Spatial Amsan GitHub repository (Apache-2.0, ECCV 2026).',
  headline: 'Mean overall accuracy across Tangram (Task 1) and Wooden Puzzle (Task 2).',
  stats: {
    tangram: { name: 'Task 1 Tangram Overall', unit: '%' },
    woodenPuzzle: { name: 'Task 2 Wooden Puzzle Overall', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { text } = await fetchFirstOk([this.feed]);
    const tables = parseMdTables(text).filter((t) => t[0]?.some((c) => /^Overall$/i.test(cleanCell(c))));
    if (tables.length < 2) throw new Error('spatial-amsan: expected two task tables');
    const byModel = new Map<string, { t1?: number; t2?: number }>();
    for (const [idx, tbl] of [tables[0], tables[1]].entries()) {
      for (const r of tbl.slice(1)) {
        const name = cleanCell(r[0] || '');
        if (!name || isRefRow(name)) continue;
        const ov = firstNum(r[7]);
        if (ov === undefined) continue;
        const entry = byModel.get(name) ?? {};
        if (idx === 0) entry.t1 = ov;
        else entry.t2 = ov;
        byModel.set(name, entry);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [name, { t1, t2 }] of byModel) {
      if (t1 === undefined || t2 === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((t1 + t2) / 2, 2),
        metrics: { tangram: t1, woodenPuzzle: t2 },
      });
    }
    return rows;
  },
};

export default board;
