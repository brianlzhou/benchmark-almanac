import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.24669';

export default {
  benchmark: 'movie2game-bench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Movie2Game-Bench (arXiv:${ARXIV}) HTML Tables 1, S7 and S10.`,
  headline: 'Movie2Game-Bench overall playable game adaptation score (0 to 100, higher is better) across 22 films in each model primary harness from Table 1.',
  parts: {
    generalTotal: 'General evaluation total',
    movieSpecific: 'Movie-specific evaluation',
    playtesting: 'Playtesting',
  },
  stats: {
    cost: { name: 'Mean generation cost per film', unit: 'usd', better: 'lower', note: 'Table S10 includes model and media generation. The cost column rounds to four significant digits.' },
    exactCostUsd: { name: 'Cost per film before rounding', unit: 'usd', better: 'lower', note: 'Source value when the cost column loses precision.' },
    filmMinutes: { name: 'Mean generation time per film', unit: 'minutes', better: 'lower' },
    filmTokensM: { name: 'Mean tokens per film (millions)', unit: 'millions', better: 'lower', note: 'The total includes cached input across requests.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 1\b/i.test(x.caption) && /Playtesting/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('movie2game-bench: Table 1 not found');

    const intervals = tables.find((x) => /^Table S7\b/.test(x.caption) && x.rows[0][2] === '95% CI');
    const efficiency = tables.find((x) => /^Table S10\b/.test(x.caption) && x.rows[0][2].startsWith('Cost (USD)'));
    if (!intervals || !efficiency || !efficiency.rows[0][3].startsWith('Tokens (M)') ||
        !efficiency.rows[0][4].startsWith('Time (min)')) throw new Error('movie2game-bench: S7 or S10 changed');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const model = (r[0] ?? '').trim();
      const rawH = (r[1] ?? '').trim();
      const harness = rawH === 'CC' ? 'Claude Code' : (rawH === 'DSH' ? 'DeepSeek Harness' : rawH);
      if (!model || isRefRow(model)) continue;
      const overall = firstNum(r[8]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      const gt = firstNum(r[5]); if (gt !== undefined) metrics.generalTotal = round(gt, 1);
      const ms = firstNum(r[6]); if (ms !== undefined) metrics.movieSpecific = round(ms, 1);
      const pt = firstNum(r[7]); if (pt !== undefined) metrics.playtesting = round(pt, 1);
      const ciRows = intervals.rows.slice(1).filter((x) => x[0] === model);
      const usage = efficiency.rows.slice(1).filter((x) => x[0] === model && x[1] === rawH);
      const ci = ciRows[0]?.[2].replace(/\s/g, '').match(/^\[(\d+\.\d+),(\d+\.\d+)\]$/);
      if (!ci || ciRows.length !== 1 || Number(ciRows[0][1]) !== overall || usage.length !== 1 ||
          Number(usage[0][5]) !== overall || !usage[0].slice(2, 5).every((v) => /^\d+\.\d+$/.test(v)))
        throw new Error('movie2game-bench: check primary system ' + model);
      const cost = Number(usage[0][2]);
      // Retain the source precision where the four-significant-digit cost column rounds.
      if (Number(cost.toPrecision(4)) !== cost) metrics.exactCostUsd = cost;
      metrics.filmTokensM = Number(usage[0][3]);
      metrics.filmMinutes = Number(usage[0][4]);
      rows.push({
        model: guardSnapshot(model),
        score: round(overall, 1),
        low: Number(ci[1]),
        high: Number(ci[2]),
        cost,
        ...(harness ? { harness } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`movie2game-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
