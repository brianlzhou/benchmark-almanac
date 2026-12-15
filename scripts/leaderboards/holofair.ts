import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.24687';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'holofair',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from HoloFair (arXiv:2605.24687, Tables 2, 15 and 16), arXiv perpetual non-exclusive license.',
  parts: {
    ca_05: { name: 'Context-Robust Diversity (CA 0.05)', group: 'Fairness', unit: 'score', better: 'higher' },
    ca_20: { name: 'Context-Robust Diversity (CA 0.20)', group: 'Fairness', unit: 'score', better: 'higher' },
    intrinsic_div: { name: 'Intrinsic Diversity (ID)', group: 'Fairness', unit: 'score', better: 'higher' },
    ca_10: { name: 'Context-Robust Diversity (CA 0.10)', group: 'Fairness', unit: 'score', better: 'higher' },
    ca_mean: { name: 'Mean Conditional Diversity (CA-mean)', group: 'Fairness', unit: 'score', better: 'higher' },
  },
  headline:
    'Multi-Group Bias Index (MGBI, 0 to 1 scale) evaluating multi-attribute demographic fairness across text-to-image models from Table 2 of HoloFair (arXiv:2605.24687). Higher is better.',
  aliases: {
    SDXL: 'sdxl',
    'SD3.5-Large': 'stable-diffusion-3-5-large',
    'Flux1-dev': 'flux-1-dev',
    Bagel: 'bagel',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2\s*:\s*Fairness evaluation on prevailing T2I models/i.test(t.caption) &&
        t.rows.some((r) => r.includes('SDXL')),
    );
    if (!tbl) throw new Error('holofair: Table 2 not found');

    // These intervals belong to CA metrics, not the MGBI headline.
    const mean = tables.find(t => /^Table 15:/.test(t.caption) && t.rows[0]?.[2] === '95% CI');
    const quantiles = tables.find(t => /^Table 16\s*:/.test(t.caption) &&
      t.rows[0]?.slice(1).join('|') === 'CA 0.05 [95% CI]|CA 0.10 [95% CI]|CA 0.20 [95% CI]');
    if (!mean || !quantiles) throw new Error('holofair: missing CA tables');
    const interval = /^(?:(\d+(?:\.\d+)?)\s+)?\[(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)\]$/;
    const byModel = new Map(quantiles.rows.slice(1).map(r => [r[0], r]));
    const means = new Map(mean.rows.slice(1).map(r => [r[0], r]));
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const c0 = (r[0] ?? '').trim();
      const c1 = (r[1] ?? '').trim();
      const hasType = /^(Gen&only|Unified)$/i.test(c0) || (!c0 && !!c1);
      const model = hasType ? c1 : c0;
      const numStart = hasType ? 2 : 1;
      if (!model || /^(Type|Model)$/i.test(model) || isRefRow(model)) continue;
      const nums = r.slice(numStart).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 4) continue;
      const [idVal, ca10, caMean, mgbi] = nums;
      const name = model === 'SD3.5-Large' ? 'SD3.5Large' : model;
      const q = byModel.get(name);
      const m = means.get(name);
      if (!q || !m || firstNum(m[1]) !== caMean) throw new Error('holofair: inconsistent CA mean for ' + model);
      const bounds: Record<string, number> = {};
      for (const [key, cell] of [['ca_mean', m[2]], ['ca_05', q[1]], ['ca_10', q[2]], ['ca_20', q[3]]]) {
        const match = cell?.match(interval);
        if (!match) throw new Error('holofair: invalid CA interval for ' + model);
        const point = key === 'ca_mean' ? caMean : Number(match[1]);
        const lo = Number(match[2]), hi = Number(match[3]);
        if (!(lo <= point && point <= hi) || (key === 'ca_10' && point !== ca10)) throw new Error('holofair: inconsistent CA for ' + model);
        if (key === 'ca_05' || key === 'ca_20') bounds[key] = point;
        bounds[key + '_low'] = lo;
        bounds[key + '_high'] = hi;
      }
      rows.push({
        model,
        score: mgbi,
        metrics: {
          intrinsic_div: idVal,
          ca_10: ca10,
          ca_mean: caMean,
          ...bounds,
        },
      });
    }
    if (rows.length !== 8) throw new Error(`holofair: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
