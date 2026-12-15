import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.41076';

// Table 11 spells the three GPT display names with spaces in the appendices.
const appendixNames: Record<string, string> = {
  'GPT-5.6-Sol': 'GPT-5.6 Sol',
  'GPT-5.6-Terra': 'GPT-5.6 Terra',
  'GPT-5.6-Luna': 'GPT-5.6 Luna',
};

const seedStats = Object.fromEntries([1, 2, 3].flatMap((seed) => [
  ['seed' + seed + 'Strict', { name: 'Seed ' + seed + ' strict pass', unit: '%', better: 'higher' }],
  ['seed' + seed + 'Passed', { name: 'Seed ' + seed + ' worlds passed', unit: 'count', better: 'higher' }],
  ['seed' + seed + 'Outcome', { name: 'Seed ' + seed + ' outcome completion', unit: '%', better: 'higher' }],
  ['seed' + seed + 'Completed', { name: 'Seed ' + seed + ' worlds completed', unit: 'count', better: 'higher' }],
  ['seed' + seed + 'Steps', { name: 'Seed ' + seed + ' steps per world', unit: 'count', better: 'lower' }],
  ['seed' + seed + 'CapHits', { name: 'Seed ' + seed + ' action cap hits', unit: 'count', better: 'lower' }],
] as const));

function worldRate(cell: string) {
  const m = cell.match(/^(\d+)\/47 \((\d+(?:\.\d+)?)%\)$/);
  if (!m) throw new Error('baba-bench: expected a count over 47 and a published percentage');
  return { worlds: Number(m[1]), rate: Number(m[2]) };
}

export default {
  benchmark: 'baba-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from BABA-Bench (arXiv:${ARXIV}) HTML Tables 2, 10, 12, 13 and 15.`,
  headline: 'BABA-Bench strict Pass@1 rate (%) across 47 interactive patient-advocacy worlds from Table 2, with outcome reach rate in stats.',
  stats: {
    ...seedStats,
    runs: { name: 'World runs across all seeds', unit: 'count' },
    anySeed: { name: 'Strict pass on any seed', unit: '%', better: 'higher' },
    anySeedWorlds: { name: 'Worlds passed on any seed', unit: 'count', better: 'higher' },
    responseTokenLimit: { name: 'Output limit per model response', unit: 'tokens', note: 'Shared cap from Table 10. It does not measure usage.' },
    outcome: { name: 'Outcome reach rate', unit: '%', better: 'higher' },
    steps: { name: 'Steps per world', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 2\b/i.test(x.caption) && /Pass@1/i.test((x.rows[1] ?? []).join(' ')));
    if (!t) throw new Error('baba-bench: Table 2 not found');

    const settings = tables.find((x) => /^Table 10\b/.test(x.caption))?.rows;
    const seeds = settings?.find(([k]) => k === 'Independent seeds')?.[1].match(/^(\d+) per evaluated model$/);
    const limit = settings?.find(([k]) => k === 'Maximum output tokens')?.[1].match(/^([\d,]+) per model response$/);
    const runs = tables.find((x) => /^Table 12\b/.test(x.caption) && x.rows[0][1] === 'Runs');
    const any = tables.find((x) => /^Table 13\b/.test(x.caption) && x.rows[0][2] === 'Any seed');
    const bySeed = tables.find((x) => /^Table 15\b/.test(x.caption) && x.rows[0][1] === 'Seed');
    if (seeds?.[1] !== '3' || !limit || !runs || !any || !bySeed)
      throw new Error('baba-bench: shared settings or per-seed tables changed');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const pass1 = firstNum(r[3]);
      if (pass1 === undefined) continue;
      const reasoning = (r[1] ?? '').trim();
      const metrics: Record<string, number> = {};
      const out = firstNum(r[2]); if (out !== undefined) metrics.outcome = round(out, 1);
      const steps = firstNum(r[9]); if (steps !== undefined) metrics.steps = round(steps, 1);
      const cost = firstNum(r[10]);
      const appendix = appendixNames[name] ?? name;
      const runRows = runs.rows.slice(1).filter(([m]) => m === appendix);
      const anyRows = any.rows.slice(1).filter(([m]) => m === appendix);
      const seedRows = bySeed.rows.slice(1).filter(([m]) => m === appendix);
      if (runRows.length !== 1 || runRows[0][1] !== '141' || anyRows.length !== 1 ||
          seedRows.map((r) => r[1]).sort().join() !== '1,2,3')
        throw new Error('baba-bench: check appendix rows for ' + name);
      metrics.runs = Number(runRows[0][1]);
      metrics.responseTokenLimit = Number(limit[1].replace(/,/g, ''));
      const anyResult = worldRate(anyRows[0][2]);
      metrics.anySeed = anyResult.rate;
      metrics.anySeedWorlds = anyResult.worlds;
      for (const [, seed, pass, complete, steps, hits] of seedRows) {
        const key = 'seed' + seed;
        const strict = worldRate(pass);
        const outcome = worldRate(complete);
        metrics[key + 'Strict'] = strict.rate;
        metrics[key + 'Passed'] = strict.worlds;
        metrics[key + 'Outcome'] = outcome.rate;
        metrics[key + 'Completed'] = outcome.worlds;
        if (!/^\d+(?:\.\d+)?$/.test(steps) || !/^\d+$/.test(hits)) throw new Error('baba-bench: invalid seed counts');
        metrics[key + 'Steps'] = Number(steps);
        metrics[key + 'CapHits'] = Number(hits);
      }
      rows.push({
        model: guardSnapshot(name),
        trials: Number(seeds[1]),
        score: round(pass1, 1),
        ...(reasoning && reasoning !== '-' ? { setting: `${reasoning.toLowerCase()} reasoning` } : {}),
        ...(cost !== undefined ? { cost: round(cost, 2) } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`baba-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
