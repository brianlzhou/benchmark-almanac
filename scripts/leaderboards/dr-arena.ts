// DR-Arena (arXiv:2601.10504, ACL 2026 SAC Highlight Award): Automated Evaluation Framework for Deep Research Agents.
// Reads the live official Elo leaderboard table from inlp-lab.github.io/DR-Arena/leaderboard/.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables, text } from '../lib/html.ts';

const PAGE = 'https://inlp-lab.github.io/DR-Arena/leaderboard/';
const ORIGIN = 'https://inlp-lab.github.io';

const board: Leaderboard = {
  benchmark: 'dr-arena',
  url: PAGE,
  feed: PAGE,
  terms: 'Official DR-Arena leaderboard published by iNLP-Lab on GitHub Pages.',
  aliases: {
    'Qwen3-235B': 'qwen3-235b-a22b',
  },
  stats: {
    winRateVsSeed16: { name: 'Win rate against Seed 1.6', unit: '%', better: 'higher', note: 'The head-to-head matrix reports observed wins from the row model’s perspective.' },
    matches: { name: 'Matches', unit: 'count' },
    wins: { name: 'Wins', unit: 'count', better: 'higher' },
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const tbls = tables(html);
    const main = tbls.find((t) => t.length >= 10 && t[0]?.some((c) => /^Elo$/i.test(c.text)));
    if (!main) throw new Error('DR-Arena leaderboard table not found');

    const matrix = tbls.find(t => t[0]?.[0]?.text === 'vs');
    const seed = matrix?.[0].findIndex(c => c.text === 'Seed 1.6') ?? -1;
    const pairs = new Map<string, number>();
    for (const r of matrix?.slice(1) ?? []) {
      const rate = num(r[seed]?.text);
      if (rate !== undefined) pairs.set(r[0].text, rate);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(1)) {
      if (r.length < 7) continue;
      const anchor = r[1].html.match(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/i);
      const model = anchor ? text(anchor[2]) : r[1].text;
      const href = anchor?.[1];
      const elo = num(r[2].text);
      if (!model || elo === undefined) continue;

      const metrics: Record<string, number> = {};
      const versusSeed = pairs.get(model);
      if (versusSeed !== undefined) metrics.winRateVsSeed16 = versusSeed;
      const matches = num(r[3].text);
      const wins = num(r[4].text);
      const winRate = num(r[6].text);
      if (matches !== undefined) metrics.matches = matches;
      if (wins !== undefined) metrics.wins = wins;
      if (winRate !== undefined) metrics.winRate = winRate;

      rows.push({
        model,
        score: elo,
        ...(href ? { link: href.startsWith('http') ? href : `${ORIGIN}${href}` } : {}),
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`DR-Arena parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
