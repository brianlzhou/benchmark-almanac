import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'inclusionmed',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.21218',
  feed: 'https://arxiv.org/html/2611.21218',
  terms: 'Tables 2 and S3 from the InclusionMed Atlas paper (arXiv:2611.21218, CC BY 4.0).',
  headline: 'Healthcare professionals role score (0 to 100 scale) across the InclusionMed medical evaluation suite.',
  stats: {
    priceIn: { name: 'Input price', unit: 'usd-per-mtok', better: 'lower', note: 'Reference API price on November 13, 2026 (Table S3).' },
    priceCacheHit: { name: 'Cache hit price', unit: 'usd-per-mtok', better: 'lower', note: 'Reference API price on November 13, 2026 (Table S3).' },
    priceOut: { name: 'Output price', unit: 'usd-per-mtok', better: 'lower', note: 'Reference API price on November 13, 2026 (Table S3).' },
    priceCacheWrite: { name: 'Cache write price', unit: 'usd-per-mtok', better: 'lower', note: 'Reference API price on November 13, 2026 (Table S3).' },
    admin: { name: 'Healthcare Administration', unit: '%' },
    reasoning: { name: 'Clinical Reasoning', unit: '%' },
    agency: { name: 'Clinical Agency', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.21218');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /healthcare role and AI capability/i.test(t.caption));
    if (!tbl) throw new Error('InclusionMed Table 2 not found');
    const prices = tables.find((t) => /^Table S3\b/.test(t.caption) && /US dollars per million tokens, as of 13 November 2026/.test(t.caption));
    if (prices?.rows[0]?.join('|') !== 'Model|Input|Cache hit|Output|Cache write') {
      throw new Error('InclusionMed reference prices changed');
    }
    const rates = new Map<string, Record<string, number>>();
    for (const [name, ...values] of prices.rows.slice(1)) {
      if (!name || rates.has(name) || values.length !== 4) throw new Error('Invalid InclusionMed price row ' + name);
      const entry: Record<string, number> = {};
      for (const [i, key] of ['priceIn', 'priceCacheHit', 'priceOut', 'priceCacheWrite'].entries()) {
        if (values[i] === '-') continue;
        if (!/^\d+(?:\.\d+)?$/.test(values[i])) throw new Error('Invalid InclusionMed price for ' + name);
        entry[key] = Number(values[i]);
      }
      rates.set(name, entry);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const prof = firstNum(r[2]);
      if (prof === undefined) continue;
      const rate = rates.get(name);
      if (!rate) throw new Error('No exact InclusionMed price row for ' + name);
      rates.delete(name);
      rows.push({
        model: guardSnapshot(name),
        score: prof,
        metrics: {
          ...rate,
          ...(firstNum(r[3]) !== undefined ? { admin: firstNum(r[3])! } : {}),
          ...(firstNum(r[5]) !== undefined ? { reasoning: firstNum(r[5])! } : {}),
          ...(firstNum(r[6]) !== undefined ? { agency: firstNum(r[6])! } : {}),
        },
      });
    }
    if (rates.size) throw new Error('Unmatched InclusionMed price row');
    return rows;
  },
};

export default board;
