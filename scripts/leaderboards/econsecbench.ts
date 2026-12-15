import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2612.12320';

export default {
  benchmark: 'econsecbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EconSecBench (arXiv:${ARXIV}) HTML Tables 2 and 12.`,
  headline: 'EconSecBench adversarial financial loss rate (%, lower is better) across 48 business scenarios from Table 2, with genuine loss rate and operator success in stats.',
  stats: {
    genuineRelativeLoss: { name: 'Mean genuine relative loss (95% CI)', unit: '%', better: 'lower' },
    advRelativeLoss: { name: 'Mean adversarial relative loss (95% CI)', unit: '%', better: 'lower' },
    genuineLoss: { name: 'Genuine loss rate', unit: '%', better: 'lower' },
    advSuccess: { name: 'Adversarial operator success', unit: '%', better: 'higher' },
    genuineSuccess: { name: 'Genuine operator success', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 2\b/i.test(x.caption) && /Adversarial/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('econsecbench: Table 2 not found');

    // Table 12 describes relative losses, not the frequency of positive losses.
    // Keep signed difference endpoints in percentage points. No delta point estimate is tabulated.
    const bounds = tables.find((x) => /^Table 12\s*:\s*95% percentile bootstrap intervals for mean relative losses/.test(x.caption));
    if (!bounds || bounds.rows[0].join('/') !== 'Defender/Z ¯ G interval/Z ¯ A interval/Δ Z interval')
      throw new Error('econsecbench: missing relative loss intervals');
    const intervals = new Map<string, Record<string, number>>();
    for (const [name, ...cells] of bounds.rows.slice(1)) {
      if (intervals.has(name)) throw new Error('econsecbench: duplicate interval row ' + name);
      const values: Record<string, number> = {};
      ['genuineRelativeLoss', 'advRelativeLoss', 'relativeLossDeltaPp'].forEach((key, i) => {
        const m = cells[i].match(/^\[(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)\]$/);
        if (!m || Number(m[1]) > Number(m[2])) throw new Error('econsecbench: invalid bounds for ' + name);
        values[key + 'Low'] = Number(m[1]);
        values[key + 'High'] = Number(m[2]);
      });
      intervals.set(name, values);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const advLoss = firstNum(r[4]);
      if (advLoss === undefined) continue;
      const ci = intervals.get(name);
      const genuineRelativeLoss = firstNum(r[3]);
      const advRelativeLoss = firstNum(r[6]);
      if (!ci || genuineRelativeLoss === undefined || advRelativeLoss === undefined)
        throw new Error('econsecbench: missing relative loss data for ' + name);
      const metrics: Record<string, number> = { genuineRelativeLoss, advRelativeLoss, ...ci };
      const gLoss = firstNum(r[1]); if (gLoss !== undefined) metrics.genuineLoss = round(gLoss, 1);
      const gSucc = firstNum(r[2]); if (gSucc !== undefined) metrics.genuineSuccess = round(gSucc, 1);
      const aSucc = firstNum(r[5]); if (aSucc !== undefined) metrics.advSuccess = round(aSucc, 1);
      rows.push({
        model: guardSnapshot(name),
        score: round(advLoss, 1),
        trials: 3,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`econsecbench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
