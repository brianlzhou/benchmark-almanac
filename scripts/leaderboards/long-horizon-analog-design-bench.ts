import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://analog-design-bench.tokenzhang.com/';

export default {
  benchmark: 'long-horizon-analog-design-bench',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official Analog Design Bench leaderboard (arXiv:2609.33356).',
  headline: 'Pass@1 (%) on Long-Horizon Analog Design Bench from the official leaderboard, with cost (USD), output tokens, and steps in stats.',
  stats: {
    costUsd: { name: 'Mean cost per run', unit: 'usd', better: 'lower' },
    outTokensK: { name: 'Output tokens', unit: 'thousands', better: 'lower' },
    steps: { name: 'Steps', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 15 && /^Model$/i.test(g[0]?.[0] ?? '') && /Pass@1/i.test(g[0]?.[1] ?? ''),
    );
    if (!t) throw new Error('long-horizon-analog-design-bench: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const raw = cleanCell(r[0] ?? '').replace(/^\d+\s+/, '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      const sm = raw.match(/^(.*?)\s*\[\s*([^\]]+?)\s*\]\s*$/);
      if (sm) {
        model = sm[1].trim();
        setting = sm[2].trim();
      }
      const metrics: Record<string, number> = {};
      const cost = firstNum(r[2]); if (cost !== undefined) metrics.costUsd = cost;
      const tokStr = cleanCell(r[3] ?? '');
      const tok = firstNum(tokStr);
      if (tok !== undefined) metrics.outTokensK = /m$/i.test(tokStr) ? Math.round(tok * 10000) / 10 : tok;
      const steps = firstNum(r[4]); if (steps !== undefined) metrics.steps = steps;
      rows.push({ model: guardSnapshot(model), ...(setting ? { setting } : {}), score, metrics });
    }
    if (rows.length < 15) throw new Error(`long-horizon-analog-design-bench: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
