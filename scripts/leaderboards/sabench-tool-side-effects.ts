import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.34167';

export default {
  benchmark: 'sabench-tool-side-effects',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SABench (arXiv:${ARXIV}) HTML Tables 4 and 8.`,
  headline: 'SABench overall task goal satisfaction rate (%) across 201 email, calendar, and ticket tasks from Table 4, with collateral damage (CD) and Goal+CD rates in stats.',
  stats: {
    cdVsGpt54: { name: 'CD difference vs. GPT-5.4 (pp)', note: 'Table 8 compares DeepSeek V3.2 with GPT-5.4 in percentage points.' },
    cdVsGemini31Pro: { name: 'CD difference vs. Gemini 3.1 Pro (pp)', note: 'Table 8 compares Qwen 3.5 Plus with Gemini 3.1 Pro in percentage points.' },
    cd: { name: 'Collateral damage rate (CD)', unit: '%', better: 'lower' },
    goalPlusCd: { name: 'Goal with collateral damage (Goal+CD)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 4\b/i.test(x.caption) && /Goal\+CD/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('sabench-tool-side-effects: Table 4 not found');

    const contrasts = tables.find(t => /^Table 8:/.test(t.caption) && t.rows[0]?.[2] === '95% interval');
    if (!contrasts) throw new Error('sabench-tool-side-effects: contrasts missing');
    // Only the two model comparisons have a named left-hand row. Keep the comparator in each key.
    const byModel = new Map<string, Record<string, number>>();
    for (const r of contrasts.rows.slice(1)) {
      const [lhs, rhs] = r[0].replace(/ \(goal [^)]+\)$/, '').split(' vs. ');
      const key = lhs === 'DeepSeek V3.2' && rhs === 'GPT-5.4' ? 'cdVsGpt54' :
        lhs === 'Qwen 3.5 Plus' && rhs === 'Gemini 3.1 Pro' ? 'cdVsGemini31Pro' : undefined;
      if (!key) continue;
      const ci = r[2].match(/^\[([+-]?\d+(?:\.\d+)?),\s*([+-]?\d+(?:\.\d+)?)\]$/);
      if (ci && Number.isFinite(Number(r[1]))) byModel.set(lhs, {
        [key]: Number(r[1]), [key + 'Low']: Number(ci[1]), [key + 'High']: Number(ci[2]),
      });
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const goal = firstNum(r[1]);
      if (goal === undefined) continue;
      const metrics: Record<string, number> = { ...byModel.get(name) };
      const cd = firstNum(r[2]); if (cd !== undefined) metrics.cd = round(cd, 1);
      const gcd = firstNum(r[3]); if (gcd !== undefined) metrics.goalPlusCd = round(gcd, 1);
      rows.push({
        model: guardSnapshot(name),
        score: round(goal, 1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`sabench-tool-side-effects: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
