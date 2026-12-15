// EgoThink: official leaderboard table on adacheng.github.io/EgoThink/#leaderboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { cleanModel, guardSnapshot } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://adacheng.github.io/EgoThink/#leaderboard';
const FEED = 'https://adacheng.github.io/EgoThink/';

const board: Leaderboard = {
  benchmark: 'egothink',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard published by the EgoThink authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  aliases: {
    'LLaVA-1.5-7B': 'llava-v1-5-7b',
  },
  parts: {
    exist: { name: 'Existence', group: 'Dimension' },
    attr: { name: 'Attribute', group: 'Dimension' },
    afford: { name: 'Affordance', group: 'Dimension' },
    activity: { name: 'Activity', group: 'Dimension' },
    loc: { name: 'Localization', group: 'Dimension' },
    spatial: { name: 'Spatial', group: 'Dimension' },
    count: { name: 'Counting', group: 'Dimension' },
    compar: { name: 'Comparison', group: 'Dimension' },
    situated: { name: 'Situated reasoning', group: 'Dimension' },
    forecasting: { name: 'Forecasting', group: 'Dimension' },
    nav: { name: 'Navigation', group: 'Dimension' },
    assist: { name: 'Assistance', group: 'Dimension' },
  },
  async fetch() {
    const html = await fetchText(FEED);
    const t = tables(html)[0];
    if (!t || t.length < 2) throw new Error('EgoThink: leaderboard table not found');

    const keys = [
      'exist',
      'attr',
      'afford',
      'activity',
      'loc',
      'spatial',
      'count',
      'compar',
      'situated',
      'forecasting',
      'nav',
      'assist',
    ] as const;

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 14) continue;
      const raw = cleanModel(r[0].text);
      const avg = num(r[1].text);
      if (!raw || avg === undefined) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys.length; i++) {
        const v = num(r[2 + i]?.text);
        if (v !== undefined) metrics[keys[i]] = v;
      }
      rows.push({
        model: guardSnapshot(raw),
        score: avg,
        metrics,
      });
    }
    if (!rows.length) throw new Error('EgoThink: no valid rows');
    return rows;
  },
};

export default board;
