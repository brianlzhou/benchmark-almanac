import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.14381';

export default {
  benchmark: 'aced-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ACED-Bench (arXiv:${ARXIV}) HTML Tables 2 and 4.`,
  headline: 'ACED-Bench Core accuracy (%) under the Modular active causal experimentation agent from Table 2 (reported proportions scaled to percent), with Active and Active+Code settings in stats.',
  stats: {
    qualModular: { name: 'Qual Modular accuracy', unit: '%', better: 'higher' },
    qualModularLow: { name: 'Qual Modular 95% lower limit', unit: '%' },
    qualModularHigh: { name: 'Qual Modular 95% upper limit', unit: '%' },
    active: { name: 'Core Active accuracy', unit: '%', better: 'higher' },
    activeCode: { name: 'Core Active+Code accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 2\b/i.test(x.caption) && /Active\+Code/i.test((x.rows[1] ?? []).join(' ')));
    if (!t) throw new Error('aced-bench: Table 2 not found');

    const toPct = (x: number) => round(x <= 1 ? x * 100 : x, 1);
    // Table 4 supplies model-specific, world-clustered intervals. The Table 8 reference repeats one row.
    const intervals = tables.find((x) => /^Table 4\b/.test(x.caption) && x.rows[0]?.[4] === 'Modular');
    const modular = new Map<string, number[]>();
    let block = '';
    for (const r of intervals?.rows.slice(1) ?? []) {
      if (r[0] === 'Core' || r[0] === 'Qual') { block = r[0]; continue; }
      const m = r[4]?.match(/^([01]\.\d+) \[([01]\.\d+), ([01]\.\d+)\]$/);
      if (!block || !m) continue;
      const [center, low, high] = m.slice(1).map((s) => toPct(Number(s)));
      if (0 <= low && low <= center && center <= high && high <= 100) {
        modular.set(block + '|' + r[0], [center, low, high]);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const mod = firstNum(r[4]);
      if (mod === undefined) continue;
      const metrics: Record<string, number> = {};
      const act = firstNum(r[2]); if (act !== undefined) metrics.active = toPct(act);
      const actC = firstNum(r[3]); if (actC !== undefined) metrics.activeCode = toPct(actC);
      const core = modular.get('Core|' + name);
      const qual = modular.get('Qual|' + name);
      const qualValue = firstNum(r[5]);
      if (qual && qualValue !== undefined && qual[0] === toPct(qualValue)) {
        [metrics.qualModular, metrics.qualModularLow, metrics.qualModularHigh] = qual;
      }
      rows.push({
        ...(core && core[0] === toPct(mod) && core[1] < core[2] ? { low: core[1], high: core[2] } : {}),
        model: guardSnapshot(name),
        score: toPct(mod),
        setting: 'Modular',
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 12) throw new Error(`aced-bench: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
