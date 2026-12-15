import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.39164';

export default {
  benchmark: 'manifestobench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ManifestoBench (arXiv:${ARXIV}) HTML Tables 1, 4, 6, 7 and 8.`,
  headline: 'ManifestoBench flat-prompt exact policy-code accuracy (%) across 150,000 election manifesto quasi-sentences from Table 1 (reported proportions scaled to percent).',
  stats: {
    restricted30k: { name: 'Restricted list, 30K exact change (pp)', unit: 'score', note: 'Table 6 restricted minus full list with gold domain, in percentage points.' },
    restricted5k: { name: 'Restricted list, matched 5K exact change (pp)', unit: 'score', note: 'Table 6 fixed-cap comparison with gold domain, in percentage points.' },
    flatHigh30k: { name: 'High reasoning vs. base, 30K exact change (pp)', unit: 'score', note: 'Table 4 compares flat prompts with different output budgets.' },
    budgetExact: { name: 'High vs. low reasoning, 30K exact change (pp)', unit: 'score', note: 'Table 7 holds the output cap at 4,096 tokens.' },
    budgetDomain: { name: 'High vs. low reasoning, 30K domain change (pp)', unit: 'score', note: 'Table 7 holds the output cap at 4,096 tokens.' },
    tempLowReasoning: { name: 'Temperature effect, 30K low-reasoning exact change (pp)', unit: 'score', note: 'Table 8 compares temperature 0.7 with 0 at a fixed output cap.' },
    tempHighReasoning: { name: 'Temperature effect, 30K high-reasoning exact change (pp)', unit: 'score', note: 'Table 8 compares temperature 0.7 with 0 at a fixed output cap.' },
    domainAcc: { name: 'Domain accuracy', unit: '%', better: 'higher' },
    macroF1: { name: 'Macro F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const flat = tables.find(x => /^Table 4: Flat-prompt/.test(x.caption));
    const lists = tables.find(x => /^Table 6: Restricted minus/.test(x.caption));
    const fixed = tables.find(x => /^Table 7: Output-budget-controlled/.test(x.caption));
    const temp = tables.find(x => /^Table 8: Temperature sensitivity/.test(x.caption));
    if (flat?.rows[0]?.[4] !== 'Δ exact [95% CI]' || lists?.rows[0]?.[1] !== '30K difference [95% CI]' ||
        lists.rows[0][2] !== 'Matched 5K difference [95% CI]' || fixed?.rows[0]?.[4] !== 'Δ domain [95% CI]' ||
        fixed.rows[0][3] !== 'Δ exact [95% CI]' || temp?.rows[0]?.[4] !== 'Δ exact [95% CI]') throw new Error('ManifestoBench diagnostic columns changed');
    function interval(cell: string | undefined) {
      const m = cell?.match(/^([+-]?\d+\.\d+)\s*\[([+-]?\d+\.\d+),\s*([+-]?\d+\.\d+)\]$/);
      if (!m || !(+m[2] <= +m[1] && +m[1] <= +m[3])) throw new Error('Invalid manifesto-cluster interval');
      return { value: +m[1], low: +m[2], high: +m[3] };
    }
    const t = tables.find((x) => /Table 1\b/i.test(x.caption) && /Exact acc/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('manifestobench: Table 1 not found');

    const toPct = (x: number) => round(x <= 1 ? x * 100 : x, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name) || /uniform chance|optimal global/i.test(name)) continue;
      const exact = firstNum(r[1]);
      if (exact === undefined) continue;
      const metrics: Record<string, number> = {};
      const dom = firstNum(r[2]); if (dom !== undefined) metrics.domainAcc = toPct(dom);
      const mf1 = firstNum(r[3]); if (mf1 !== undefined) metrics.macroF1 = toPct(mf1);
      const primary = interval(r[1]), domain = interval(r[2]);
      metrics.domainAccLow = toPct(domain.low);
      metrics.domainAccHigh = toPct(domain.high);
      // The paper calls Mistral Small 4 "Mistral Small" in Table 1. Never attach a different model's result.
      const label = name === 'Mistral Small' ? 'Mistral Small 4' : name;
      const restricted = lists.rows.find(x => x[0] === label);
      const change = (key: string, cell?: string) => {
        const d = interval(cell);
        metrics[key] = d.value;
        metrics[key + 'Low'] = d.low;
        metrics[key + 'High'] = d.high;
      };
      change('restricted30k', restricted?.[1]);
      change('restricted5k', restricted?.[2]);
      change('flatHigh30k', flat.rows.find(x => x[0] === label + ' (high)')?.[4]);
      const high = fixed.rows.find(x => x[0] === label && x[1] === 'High reasoning');
      if (high) {
        change('budgetExact', high[3]);
        change('budgetDomain', high[4]);
        change('tempLowReasoning', temp.rows.find(x => x[0] === label && x[1] === 'Low')?.[4]);
        change('tempHighReasoning', temp.rows.find(x => x[0] === label && x[1] === 'High')?.[4]);
      }
      rows.push({
        low: toPct(primary.low),
        high: toPct(primary.high),
        model: guardSnapshot(name),
        score: toPct(exact),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 4) throw new Error(`manifestobench: expected >=4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
