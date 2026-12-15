// Video MonetBench evaluates reward models and VLMs on ranking pairs of generated videos against human preferences, including ties.
// Table 2 of the benchmark-introducing VisionReward paper publishes Video MonetBench tau (with ties) and diff (without ties) accuracy (%) for nine models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2412.21059';

const cleanModel = (raw: string): string => {
  const base = raw.replace(/\s*\([^)]*\)\s*/g, '').replace(/\s+/g, ' ').trim();
  if (/^GPT-4o$/i.test(base)) return 'GPT-4o (snapshot unspecified)';
  if (/^Gemini$/i.test(base)) return 'Gemini (version unspecified)';
  return base;
};

const board: Leaderboard = {
  benchmark: 'video-monetbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2412.21059',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2412.21059 with robots.txt allowing HTML access.',
  headline: 'Video MonetBench pairwise ranking accuracy including ties (tau %) in VisionReward Table 2',
  stats: {
    diff: { name: 'Accuracy excluding ties (diff)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatInlinePaperTables(html);
    const t = tables.find(
      tbl => tbl[0]?.includes('Video') && tbl[1]?.includes('MonetBench') && tbl[2]?.includes('tau'),
    );
    if (!t) throw new Error('VisionReward Table 2 not found');

    const tauCol = t[0].findIndex(
      (h, c) => h === 'Video' && t[1][c] === 'MonetBench' && (t[2][c] ?? '').startsWith('tau'),
    );
    const diffCol = t[0].findIndex(
      (h, c) => h === 'Video' && t[1][c] === 'MonetBench' && (t[2][c] ?? '').startsWith('diff'),
    );
    if (tauCol < 0 || diffCol < 0) throw new Error('Video MonetBench columns not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(3)) {
      const raw = (r[0] ?? '').trim();
      const score = num(r[tauCol]);
      if (!raw || score === undefined) continue;
      const diff = num(r[diffCol]);
      const metrics: Record<string, number> = {};
      if (diff !== undefined) metrics.diff = diff;
      rows.push({ model: cleanModel(raw), score, metrics });
    }
    return checked(rows);
  },
};

export default board;
