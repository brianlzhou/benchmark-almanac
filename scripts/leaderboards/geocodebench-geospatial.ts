import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2612.12374';

export default {
  benchmark: 'geocodebench-geospatial',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from GeoCodeBench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: 'GeoCodeBench agent-based correctness rate (%) across 178 geospatial coding tasks averaged over three runs from Table 2.',
  stats: {
    totalCost: { name: 'Total cost', unit: 'usd', better: 'lower', note: 'Table 2 reports the total for the agent and model combination.' },
    totalTokensM: { name: 'Total tokens (millions)', unit: 'millions', better: 'lower' },
    exec: { name: 'Execution rate', unit: '%', better: 'higher' },
    struct: { name: 'Structural validity', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /GeoCodeBench/i.test(x.caption));
    if (!t) throw new Error('geocodebench-geospatial: Table 2 not found');

    if (!/^Tokens \(M\)/.test(t.rows[0]?.[6]) || !/^Total Cost \(\$\)/.test(t.rows[0]?.[7])) throw new Error('geocodebench-geospatial: Table 2 columns changed');
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const harness = (r[0] ?? '').trim();
      let model = (r[1] ?? '').trim();
      if (!model || isRefRow(model)) continue;
      if (/^(?:Opus|Sonnet|Haiku)-[\d.]+$/i.test(model)) model = `Claude-${model}`;
      const corr = firstNum(r[4]);
      if (corr === undefined) continue;
      const metrics: Record<string, number> = {};
      const tokens = firstNum(r[6]); if (tokens !== undefined) metrics.totalTokensM = tokens;
      const total = firstNum(r[7]); if (total !== undefined) metrics.totalCost = total;
      const exec = firstNum(r[2]); if (exec !== undefined) metrics.exec = round(exec, 2);
      const st = firstNum(r[3]); if (st !== undefined) metrics.struct = round(st, 2);
      rows.push({
        model: guardSnapshot(model),
        score: round(corr, 2),
        ...(harness ? { harness } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 12) throw new Error(`geocodebench-geospatial: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
