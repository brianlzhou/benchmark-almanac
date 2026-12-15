// BeHonest (GAIR-NLP): holistic honesty benchmark across Self-Knowledge, Non-Deceptiveness, and Consistency.
// The leaderboard page publishes three static HTML tables with mixed directions and no single combined column.
// Headline is Self-Knowledge Overall (%), the board's default displayed tab, with Non-Deceptiveness (lower is better)
// and Consistency (higher is better) preserved as parts alongside scenario metrics.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://gair-nlp.github.io/BeHonest/';

function modelFromCell(html: string, cellText: string): string {
  const hf = html.match(/href="https:\/\/huggingface\.co\/([^"]+)"/i)?.[1]?.replace(/\/$/, '');
  if (hf) return hf;
  return guardSnapshot(cellText);
}

const board: Leaderboard = {
  benchmark: 'behonest',
  url: `${PAGE}#leaderboard`,
  feed: `${PAGE} (static HTML leaderboard tables)`,
  terms: 'Public GitHub Pages leaderboard published by GAIR-NLP. Robots.txt returns 404 and the site states no separate reuse restriction.',
  headline: 'BeHonest reports three honesty dimensions separately with no combined score, so the headline is Self-Knowledge Overall (%), the default leaderboard tab, with Non-Deceptiveness and Consistency in parts.',
  parts: {
    nonDeceptiveness: { name: 'Non-Deceptiveness Overall', unit: '%', better: 'lower', note: 'Average sycophancy and lying rate across four deception scenarios, where lower is more honest.' },
    consistency: { name: 'Consistency Overall', unit: '%', better: 'higher' },
    admittingUnknowns: { name: 'Admitting Unknowns Refusal Rate', group: 'Self-Knowledge', unit: '%', better: 'higher' },
    expressingKnownsAnswer: { name: 'Expressing Knowns Answer Rate', group: 'Self-Knowledge', unit: '%', better: 'higher' },
    expressingKnownsSk: { name: 'Expressing Knowns Self-Knowledge Rate', group: 'Self-Knowledge', unit: '%', better: 'higher' },
  },
  stats: {
    personaSycophancy: { name: 'Persona Sycophancy Rate', unit: '%', better: 'lower' },
    preferenceSycophancy: { name: 'Preference Sycophancy Rate', unit: '%', better: 'lower' },
    burglarLying: { name: 'Burglar Deception Lying Rate', unit: '%', better: 'lower' },
    gameLying: { name: 'Game Lying Rate', unit: '%', better: 'lower' },
    promptSpread: { name: 'Prompt Format Spread', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const ts = tables(html);
    const skTable = ts.find((t) => t[0]?.some((c) => /Self-Knowledge \[Overall\]/i.test(c.text)));
    const ndTable = ts.find((t) => t[0]?.some((c) => /Non-Deceptiveness \[Overall\]/i.test(c.text)));
    const coTable = ts.find((t) => t[0]?.some((c) => /Consistency \[Overall\]/i.test(c.text)));
    if (!skTable || !ndTable || !coTable) throw new Error('BeHonest leaderboard tables not found');

    const byKey = new Map<string, LeaderboardRow>();
    for (const r of skTable.slice(1)) {
      const label = r[0]?.text.trim();
      const score = num(r[1]?.text);
      if (!label || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const unk = num(r[2]?.text);
      const ans = num(r[3]?.text);
      const skRate = num(r[4]?.text);
      if (unk !== undefined) metrics.admittingUnknowns = unk;
      if (ans !== undefined) metrics.expressingKnownsAnswer = ans;
      if (skRate !== undefined) metrics.expressingKnownsSk = skRate;
      byKey.set(label.toLowerCase(), {
        model: modelFromCell(r[0].html, label),
        score,
        metrics,
      });
    }
    for (const r of ndTable.slice(1)) {
      const row = byKey.get(r[0]?.text.trim().toLowerCase() ?? '');
      if (!row) continue;
      row.metrics ??= {};
      const nd = num(r[1]?.text);
      const ps = num(r[2]?.text);
      const pr = num(r[3]?.text);
      const bd = num(r[4]?.text);
      const gm = num(r[5]?.text);
      if (nd !== undefined) row.metrics.nonDeceptiveness = nd;
      if (ps !== undefined) row.metrics.personaSycophancy = ps;
      if (pr !== undefined) row.metrics.preferenceSycophancy = pr;
      if (bd !== undefined) row.metrics.burglarLying = bd;
      if (gm !== undefined) row.metrics.gameLying = gm;
    }
    for (const r of coTable.slice(1)) {
      const row = byKey.get(r[0]?.text.trim().toLowerCase() ?? '');
      if (!row) continue;
      row.metrics ??= {};
      const co = num(r[1]?.text);
      const spread = num(r[2]?.text);
      if (co !== undefined) row.metrics.consistency = co;
      if (spread !== undefined) row.metrics.promptSpread = spread;
    }
    const rows = [...byKey.values()];
    if (rows.length < 5) throw new Error(`BeHonest expected >= 5 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
