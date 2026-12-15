// OSUniverse (Kentauros AI / AgentSea): multimodal GUI-navigation desktop agent benchmark.
// Static HTML leaderboard reporting Total Score (%) and five difficulty tiers (Paper, Wood, Bronze, Silver, Gold).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const URL = 'https://agentsea.github.io/osuniverse/';

const TIERS: [string, string, string][] = [
  ['Paper', 'paper', 'Paper'],
  ['Wood', 'wood', 'Wood'],
  ['Bronze', 'bronze', 'Bronze'],
  ['Silver', 'silver', 'Silver'],
  ['Gold', 'gold', 'Gold'],
];

const board: Leaderboard = {
  benchmark: 'osuniverse',
  url: URL,
  feed: `${URL} (static HTML leaderboard table)`,
  terms: 'Public static GitHub Pages leaderboard published by the OSUniverse authors (Kentauros AI / AgentSea).',
  harnesses: 'system',
  aliases: {
    'gemini-2.0-flash-001': 'gemini-2-0-flash-feb-2025',
    'gemini-2.5-pro-exp-03-25': 'gemini-2-5-pro-mar-2025',
  },
  parts: Object.fromEntries(TIERS.map(([, k, name]) => [k, { name, group: 'Difficulty', unit: '%' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const t = tables(await fetchText(URL)).find(
      (rows) => rows[0]?.some((c) => c.text === 'Agent') && rows[0]?.some((c) => /Total Score/i.test(c.text)),
    );
    if (!t) throw new Error('OSUniverse leaderboard table not found');
    const head = t[0].map((c) => c.text);
    const iScore = head.findIndex((h) => /Total Score/i.test(h));
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const rawAgent = r[0]?.text.trim();
      const score = num(r[iScore]?.text);
      if (!rawAgent || score === undefined) continue;
      const split = rawAgent.match(/^(.+?)\s+with\s+(.+)$/i);
      const harness = split ? split[1].trim() : undefined;
      const rawModel = split ? split[2].trim() : rawAgent;
      const metrics: Record<string, number> = {};
      for (const [col, k] of TIERS) {
        const idx = head.indexOf(col);
        const v = idx >= 0 ? num(r[idx]?.text) : undefined;
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({
        model: guardAmbiguousModel(rawModel),
        score,
        ...(harness ? { harness } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`OSUniverse table has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
