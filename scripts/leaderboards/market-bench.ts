import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.12264';

const MODEL_MAP: Record<string, string> = {
  'nova-premier-v1': 'Amazon Nova Premier',
  'command-a': 'Cohere Command A',
  'llama-3.1-nemotron-ultra': 'Llama-3.1-Nemotron-Ultra-253B-v1',
};

export default {
  benchmark: 'market-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Market-Bench (arXiv:${ARXIV}) HTML Tables 1 to 4, licensed under CC BY 4.0.`,
  headline: 'Market-Bench overall mean absolute error (MAE, lower is better) averaged across 15 strategy-round evaluations from Table 4, with per-strategy MAE in parts and best-run MAE and executable passes in stats.',
  parts: {
    strategy1: { name: 'Scheduled Execution', group: 'Strategy', unit: 'score', better: 'lower' },
    strategy2: { name: 'Pairs Mean-Reversion', group: 'Strategy', unit: 'score', better: 'lower' },
    strategy3: { name: 'Delta Hedging', group: 'Strategy', unit: 'score', better: 'lower' },
  },
  stats: {
    bestRunMae: { name: 'Best Run MAE', unit: 'score', better: 'lower' },
    executablePasses: { name: 'Executable Passes', unit: 'count', better: 'higher', note: 'Rounds producing an executable backtest out of 15.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /Table 1\b/i.test(t.caption) && /Strategy 1/i.test(t.caption));
    const t2 = tables.find((t) => /Table 2\b/i.test(t.caption) && /Strategy 2/i.test(t.caption));
    const t3 = tables.find((t) => /Table 3\b/i.test(t.caption) && /Strategy 3/i.test(t.caption));
    const t4 = tables.find((t) => /Table 4\b/i.test(t.caption) && /Overall Market-Bench/i.test(t.caption));
    if (!t4) throw new Error('market-bench: Table 4 not found');

    const byStrat = (t: typeof t4 | undefined) => {
      const m = new Map<string, number>();
      for (const r of (t?.rows ?? []).slice(1)) {
        const k = (r[0] ?? '').trim().toLowerCase();
        const v = firstNum(r[1]);
        if (k && v !== undefined) m.set(k, round(v, 2));
      }
      return m;
    };
    const s1 = byStrat(t1);
    const s2 = byStrat(t2);
    const s3 = byStrat(t3);

    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const mae = firstNum(r[1]);
      if (mae === undefined) continue;
      const lk = raw.toLowerCase();
      const metrics: Record<string, number> = {};
      if (s1.has(lk)) metrics.strategy1 = s1.get(lk)!;
      if (s2.has(lk)) metrics.strategy2 = s2.get(lk)!;
      if (s3.has(lk)) metrics.strategy3 = s3.get(lk)!;
      const best = firstNum(r[2]);
      if (best !== undefined) metrics.bestRunMae = round(best, 3);
      const passes = firstNum(r[3]);
      if (passes !== undefined) metrics.executablePasses = round(passes, 0);
      rows.push({
        model: guardSnapshot(MODEL_MAP[lk] ?? raw),
        score: round(mae, 2),
        metrics,
      });
    }
    if (rows.length < 13) throw new Error(`market-bench: expected >=13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
