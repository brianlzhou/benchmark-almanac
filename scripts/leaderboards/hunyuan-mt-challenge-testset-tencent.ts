// Hunyuan-MT Challenge Testset evaluates expert human-rated Chinese-English translation quality on a 0 to 4 scale across error-prone points.
// Table 10 of the benchmark-introducing Hunyuan-MT Technical Report reports ZH-to-EN, EN-to-ZH and Average human evaluation scores for 6 translation models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2509.05209';

const board: Leaderboard = {
  benchmark: 'hunyuan-mt-challenge-testset-tencent',
  static: 'paper',
  url: 'https://arxiv.org/abs/2509.05209',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2509.05209 with robots.txt allowing HTML access.',
  parts: {
    zhToEn: { name: 'ZH to EN', unit: 'score', better: 'higher' },
    enToZh: { name: 'EN to ZH', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Models' && g[0]?.[3] === 'Avg.' && g.some((r) => /Huanyuan-MT-7B|Hunyuan-MT-7B/i.test(r[0] ?? '')));
    if (!t) throw new Error('Hunyuan-MT Table 10 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      let model = (r[0] ?? '').trim();
      if (!model) continue;
      if (/^Huanyuan-MT-7B$/i.test(model)) model = 'Hunyuan-MT-7B';
      const zhToEn = num(r[1]);
      const enToZh = num(r[2]);
      const score = num(r[3]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      if (zhToEn !== undefined) metrics.zhToEn = zhToEn;
      if (enToZh !== undefined) metrics.enToZh = enToZh;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 6);
  },
};

export default board;
