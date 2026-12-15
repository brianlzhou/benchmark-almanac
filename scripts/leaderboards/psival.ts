// PSIVal (Meta Superintelligence Labs) evaluates personal agents over long-horizon simulated scenarios.
// Reads the PSIVal v0.2.5 Evaluation Results table from research.meta.ai/blog/psival.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://research.meta.ai/blog/psival';

function parseRows(html: string): LeaderboardRow[] {
  const table = tables(html).find((t) =>
    t.some((r) => r.map((c) => c.text).join(' ').includes('Average Pass rate') && r.map((c) => c.text).join(' ').includes('Pass@5')),
  );
  if (!table) throw new Error('PSIVal results table not found');

  const rows: LeaderboardRow[] = [];
  for (const r of table) {
    if (r.length < 6) continue;
    const rawModel = r[0].text.trim();
    const score = num(r[1].text);
    const passAt5 = num(r[2].text);
    const passPow5 = num(r[3].text);
    const cost = num(r[4].text);
    const maxCompactions = num(r[5].text);
    if (!rawModel || rawModel === 'Model' || score === undefined) continue;

    const settingMatch = rawModel.match(/^(.*?)\s*\(([^)]+)\)$/);
    const model = settingMatch ? settingMatch[1].trim() : rawModel;
    const setting = settingMatch ? settingMatch[2].trim() : undefined;

    const metrics: Record<string, number> = {};
    if (passAt5 !== undefined) metrics.passAt5 = passAt5;
    if (passPow5 !== undefined) metrics.passPow5 = passPow5;
    if (maxCompactions !== undefined) metrics.maxCompactions = maxCompactions;

    rows.push({
      model,
      setting,
      score,
      trials: 5,
      cost,
      metrics,
    });
  }
  return checked(rows, 5);
}

const board: Leaderboard = {
  benchmark: 'psival',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Meta publishes the PSIVal v0.2.5 evaluation table publicly on research.meta.ai and robots.txt allows /.',
  stats: {
    passAt5: { name: 'Pass@5', unit: '%', better: 'higher' },
    passPow5: { name: 'Pass^5', unit: '%', better: 'higher' },
    maxCompactions: { name: 'Max compactions', unit: 'count', better: 'lower' },
    cost: { name: 'Cost per rollout', unit: 'usd', better: 'lower' },
  },
  async fetch() {
    return parseRows(await fetchText(URL));
  },
};

export default board;
