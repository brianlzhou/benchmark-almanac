// Omni-WorldBench evaluates video world models on interaction effect fidelity, generated video quality and camera-object controllability.
// The main results table reports overall AgenticScore (0 to 100) and all three category averages across 18 models in T2V, IT2V and With Camera tracks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2603.22212';

const board: Leaderboard = {
  benchmark: 'omni-worldbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2603.22212',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2603.22212 with robots.txt allowing HTML access.',
  parts: {
    interactionAvg: { name: 'Interaction Effect Fidelity Avg.', unit: 'score', better: 'higher' },
    videoQualityAvg: { name: 'Generated Video Quality Avg.', unit: 'score', better: 'higher' },
    controllabilityAvg: { name: 'Camera-Object Controllability Avg.', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatInlinePaperTables(await paperHtml(FEED));
    const t = ts.find((g) => g[0]?.[16] === 'AgenticScore' && g[1]?.[0] === 'Model');
    if (!t) throw new Error('Omni-WorldBench main results table not found');

    const rows: LeaderboardRow[] = [];
    let setting = 'T2V';
    for (const r of t.slice(2)) {
      const first = (r[0] ?? '').trim();
      if (!first) continue;
      if (first === r[1] && /^(T2V|IT2V|With Camera)$/i.test(first)) {
        setting = first;
        continue;
      }
      const score = num(r[16]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const inter = num(r[5]);
      const vid = num(r[11]);
      const ctrl = num(r[15]);
      if (inter !== undefined) metrics.interactionAvg = inter;
      if (vid !== undefined) metrics.videoQualityAvg = vid;
      if (ctrl !== undefined) metrics.controllabilityAvg = ctrl;
      rows.push({ model: first, setting, score, metrics });
    }
    return checked(rows, 18);
  },
};

export default board;
