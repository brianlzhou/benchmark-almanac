// CrossSWE benchmarks cross-repository joint software development across 171 tasks and 13 languages.
// Table 1 reports Overall, Single-language and Multi-language Pass@1 (%) alongside token usage, steps and cost.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2611.01484v1';

function parseScaledTokens(cell: string | undefined): number | undefined {
  const m = cell?.replace(/,/g, '').trim().match(/^(\d+(?:\.\d+)?)\s*([kKmM])?$/);
  if (!m) return undefined;
  const v = Number(m[1]);
  const unit = m[2]?.toLowerCase();
  return Math.round(v * (unit === 'm' ? 1e6 : unit === 'k' ? 1e3 : 1));
}

const board: Leaderboard = {
  benchmark: 'crossswe',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.01484',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2611.01484 with robots.txt allowing HTML access.',
  parts: {
    singleLang: { name: 'Single-language', unit: '%', better: 'higher' },
    multiLang: { name: 'Multi-language', unit: '%', better: 'higher' },
  },
  stats: {
    inputTokens: { name: 'Average input tokens', unit: 'tokens', better: 'lower' },
    steps: { name: 'Average steps', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[1]?.[0] === 'Model' && g[1]?.[1] === 'Overall' && g[1]?.[7]?.includes('Cost'));
    if (!t) throw new Error('CrossSWE Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[1]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const singleLang = num(r[2]);
      const multiLang = num(r[3]);
      const inputTokens = parseScaledTokens(r[4]);
      const tokens = parseScaledTokens(r[5]);
      const steps = num(r[6]);
      const cost = num(r[7]);
      if (singleLang !== undefined) metrics.singleLang = singleLang;
      if (multiLang !== undefined) metrics.multiLang = multiLang;
      if (inputTokens !== undefined) metrics.inputTokens = inputTokens;
      if (steps !== undefined) metrics.steps = steps;
      rows.push({
        model,
        score,
        ...(cost !== undefined ? { cost } : {}),
        ...(tokens !== undefined ? { tokens } : {}),
        metrics,
      });
    }
    return checked(rows, 5);
  },
};

export default board;
