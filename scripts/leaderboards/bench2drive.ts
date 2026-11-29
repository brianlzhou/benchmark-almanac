// Bench2Drive evaluates closed-loop end-to-end autonomous driving across 220 multi-ability CARLA routes.
// Tables 10 and 11 of arXiv:2406.03877 report Driving Score, Success Rate, Efficiency, Comfortness, Avg L2, and five driving abilities.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2406.03877';

const optNum = (s: string) => {
  const cleaned = s.replace(/[%*,]/g, '').trim();
  if (!cleaned || cleaned === '-' || cleaned === '–' || cleaned === '—') return Number.NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : Number.NaN;
};

const cleanName = (s: string) =>
  s.replace(/\[[^\]]*\]/g, '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();

const board: Leaderboard = {
  benchmark: 'bench2drive',
  static: 'paper',
  url: 'https://thinklab-sjtu.github.io/Bench2Drive/',
  feed,
  terms: 'The authors publish Tables 10 and 11 on arXiv. https://arxiv.org/abs/2406.03877',
  stats: {
    successRate: { name: 'Success rate', unit: '%', better: 'higher', note: 'Share of the 220 routes completed without infraction.' },
    efficiency: { name: 'Efficiency', unit: 'score', better: 'higher', note: 'Route speed relative to surrounding traffic flow.' },
    comfortness: { name: 'Comfortness', unit: 'score', better: 'higher', note: 'Share of trajectory frames within lateral and longitudinal jerk limits.' },
    avgL2: { name: 'Open-loop Avg L2', unit: 'score', better: 'lower', note: 'Open-loop trajectory L2 error in meters.' },
    merging: { name: 'Merging', unit: '%', better: 'higher' },
    overtaking: { name: 'Overtaking', unit: '%', better: 'higher' },
    emergencyBrake: { name: 'Emergency brake', unit: '%', better: 'higher' },
    giveWay: { name: 'Give way', unit: '%', better: 'higher' },
    trafficSign: { name: 'Traffic sign', unit: '%', better: 'higher' },
    abilityMean: { name: 'Multi-ability mean', unit: '%', better: 'higher', note: 'Mean completion score across the five interactive driving abilities.' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t10 = tables.find((t) =>
      t[1]?.some((c) => /Driving Score/i.test(c)) &&
      t[1]?.some((c) => /Success Rate/i.test(c)) &&
      t[1]?.some((c) => /Comfortness/i.test(c)),
    );
    if (!t10) throw new Error('Missing Bench2Drive Table 10');

    const rows: LeaderboardRow[] = [];
    const byModel = new Map<string, LeaderboardRow>();
    for (const cells of t10.slice(2)) {
      const model = cleanName(cells[0] ?? '');
      if (!model || cells.length < 6) continue;
      const drivingScore = optNum(cells[2] ?? '');
      if (!Number.isFinite(drivingScore)) continue;
      const metrics: Record<string, number> = {};
      const avgL2 = optNum(cells[1] ?? '');
      const successRate = optNum(cells[3] ?? '');
      const efficiency = optNum(cells[4] ?? '');
      const comfortness = optNum(cells[5] ?? '');
      if (Number.isFinite(avgL2)) metrics.avgL2 = avgL2;
      if (Number.isFinite(successRate)) metrics.successRate = successRate;
      if (Number.isFinite(efficiency)) metrics.efficiency = efficiency;
      if (Number.isFinite(comfortness)) metrics.comfortness = comfortness;
      const row: LeaderboardRow = { model, score: drivingScore, metrics };
      rows.push(row);
      byModel.set(model.toLowerCase(), row);
    }

    const t11 = tables.find((t) =>
      t[1]?.includes('Merging') &&
      t[1]?.includes('Overtaking') &&
      t[1]?.includes('Emergency Brake') &&
      t[1]?.includes('Traffic Sign'),
    );
    if (t11) {
      for (const cells of t11.slice(2)) {
        const model = cleanName(cells[0] ?? '');
        const row = byModel.get(model.toLowerCase());
        if (!row) continue;
        row.metrics = row.metrics ?? {};
        const cols: [string, number][] = [
          ['merging', 1],
          ['overtaking', 2],
          ['emergencyBrake', 3],
          ['giveWay', 4],
          ['trafficSign', 5],
          ['abilityMean', 6],
        ];
        for (const [k, i] of cols) {
          const v = optNum(cells[i] ?? '');
          if (Number.isFinite(v)) row.metrics[k] = v;
        }
      }
    }

    return checked(rows, 10);
  },
};

export default board;
