// SAM 3D Body, Table 2 (S8.T2), 3DPW (14) columns PA-MPJPE, MPJPE and PVE.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { sourceTable, numberIn } from '../lib/boards/doi-source-table.ts';
import { checkpointResults, poseSources, poseStats } from '../lib/boards/doi-pose-results.ts';

const feed = 'https://arxiv.org/html/2602.15989';

export default {
  benchmark: '3dpw',
  url: 'https://arxiv.org/abs/2602.15989',
  feed,
  host: 'SAM 3D Body and 3DPW evaluation teams',
  static: 'paper',
  terms: 'The authors publish their comparisons in SAM 3D Body Table 2 and in the linked research repositories.',
  headline: 'The score is mean joint position error after alignment (PA-MPJPE) in millimeters on 3DPW. Training sets, temporal context and adaptation vary by checkpoint.',
  stats: poseStats,
  sources: poseSources,
  async fetch() {
    const table = await sourceTable(feed, 'b303e80368cc110d8c44');
    const rows: LeaderboardRow[] = table.slice(2).flatMap(r => {
      const cell = r[2];
      if (cell === '–') return [];
      const model = r[1].startsWith('3DB-') ? 'SAM 3D Body (' + r[1].split(' ')[0] + ')' : r[1].split(' ')[0];
      const settings = [r[0] === 'video' ? 'Video' : 'Single image'];
      if (cell.includes('†')) settings.push('public checkpoint');
      if (r[1].includes('∗')) settings.push('trained on RICH');
      return [{ model, setting: settings.join(', '), score: numberIn(cell), metrics: { mpjpe: numberIn(r[3]), pve: numberIn(r[4]) } }];
    });

    return checked([...rows, ...await checkpointResults()], 88);
  },
} satisfies Leaderboard;
