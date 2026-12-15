import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.17196';

const DOMAIN_KEYS: [string, string, string][] = [
  ['Spatial', 'spatial', 'Spatial'],
  ['Plant', 'plant', 'Plant'],
  ['Fluid', 'fluid', 'Fluid'],
  ['Physical', 'physical', 'Physical'],
  ['Cooking', 'cooking', 'Cooking'],
  ['Arts and Crafts', 'artsCrafts', 'Arts and Crafts'],
  ['Weather & Environ.', 'weatherEnv', 'Weather and Environment'],
  ['Animal', 'animal', 'Animal'],
  ['Office', 'office', 'Office'],
  ['Personal Care', 'personalCare', 'Personal Care'],
  ['Playground', 'playground', 'Playground'],
  ['Gardening', 'gardening', 'Gardening'],
  ['Household', 'household', 'Household'],
];

function normalizeModel(raw: string): { model: string; setting?: string } {
  if (/^Bagel-Think$/i.test(raw)) return { model: 'BAGEL', setting: 'thinking' };
  if (/^Bagel$/i.test(raw)) return { model: 'BAGEL' };
  if (/^GPT4o$/i.test(raw)) return { model: guardSnapshot('GPT-4o') };
  return { model: guardSnapshot(raw) };
}

export default {
  benchmark: 'umnibench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from UmniBench (arXiv:${ARXIV}) HTML Tables 2 and 3, licensed under CC BY 4.0.`,
  headline: 'UmniBench overall unified multimodal accuracy score (0 to 100) across Generation, Interaction, and Counterfactual turns from Table 2, with turn averages and 13 domain scores from Table 3 in parts.',
  parts: {
    generation: { name: 'Generation', group: 'Turn' },
    interaction: { name: 'Interaction', group: 'Turn' },
    counterfactual: { name: 'Counterfactual', group: 'Turn' },
    ...Object.fromEntries(DOMAIN_KEYS.map(([, k, n]) => [k, { name: n, group: 'Domain' }])),
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /eight advanced UMMs/i.test(x.caption));
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /each domain/i.test(x.caption));
    if (!t2) throw new Error('umnibench: Table 2 not found');

    const domMap = new Map<string, Record<string, number>>();
    if (t3) {
      const h3 = t3.rows[0] ?? [];
      const domLookup = new Map(DOMAIN_KEYS.map(([raw, key]) => [raw.toLowerCase(), key]));
      for (let c = 1; c < h3.length; c++) {
        const name = (h3[c] ?? '').trim().toLowerCase();
        if (!name || name === 'average') continue;
        const dm: Record<string, number> = {};
        for (const r of t3.rows.slice(1)) {
          const dk = domLookup.get((r[0] ?? '').trim().toLowerCase());
          const v = firstNum(r[c]);
          if (dk && v !== undefined) dm[dk] = round(v, 2);
        }
        domMap.set(name, dm);
      }
    }

    const h2 = t2.rows[0] ?? [];
    const rows: LeaderboardRow[] = [];
    for (let c = 2; c < h2.length; c++) {
      const raw = (h2[c] ?? '').trim();
      if (!raw) continue;
      let overall: number | undefined;
      const metrics: Record<string, number> = { ...(domMap.get(raw.toLowerCase()) ?? {}) };
      for (const r of t2.rows.slice(1)) {
        const turn = (r[0] ?? '').trim();
        const sub = (r[1] ?? '').trim();
        const v = firstNum(r[c]);
        if (v === undefined) continue;
        if (!turn && /^Ave\.?$/i.test(sub)) overall = round(v, 2);
        else if (/^Generation$/i.test(turn) && /^Ave\.?$/i.test(sub)) metrics.generation = round(v, 2);
        else if (/^Interaction$/i.test(turn) && /^Ave\.?$/i.test(sub)) metrics.interaction = round(v, 2);
        else if (/^Counterfactual$/i.test(turn) && /^Ave\.?$/i.test(sub)) metrics.counterfactual = round(v, 2);
      }
      if (overall === undefined) continue;
      const nm = normalizeModel(raw);
      rows.push({
        model: nm.model,
        ...(nm.setting ? { setting: nm.setting } : {}),
        score: overall,
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`umnibench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
