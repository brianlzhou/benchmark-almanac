// TradeRank.ai's dated report of Nof1's final Season 1 standings. The live API changed after the close.
// Nof1's TechPost1 names the six entrants and the reasoning setting. Its home page confirms the closing date.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://www.traderank.ai/alpha-arena-leaderboard';
const roster = ['Qwen 3 Max', 'DeepSeek V3.1', 'Claude Sonnet 4.5', 'Gemini 2.5 Pro', 'Grok 4', 'GPT-5'];

const board: Leaderboard = {
  benchmark: 'alpha-arena',
  url: feed,
  feed,
  host: 'TradeRank.ai',
  static: 'paper',
  terms: 'TradeRank.ai publishes these historical standings from Nof1 on its public comparison page under its site terms.',
  headline: 'TradeRank.ai reports the final percentage return on each $10,000 account in Nof1’s October 18–November 3, 2025 season.',
  stats: {
    rank: { name: 'Final rank', unit: 'count', better: 'lower' },
    account: { name: 'Final account value', unit: 'usd', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(feed);
    const sections = [...html.matchAll(/<section\b[^>]*>([\s\S]*?)<\/section>/gi)]
      .map(m => m[1])
      .filter(s => text(s.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i)?.[1] ?? '') === 'Alpha Arena Season 1 final standings');
    if (sections.length !== 1) throw new Error('Missing or ambiguous Alpha Arena Season 1 standings');
    const caption = text(sections[0].split(/<table\b/i)[0]);
    if (!caption.includes('October 18 – November 3, 2025') || !caption.includes('$10,000 stake each') ||
        !caption.includes('crypto perpetuals on Hyperliquid') || !caption.includes('Read from nof1.ai on August 6, 2026')) {
      throw new Error('Changed Alpha Arena season or source snapshot');
    }
    const data = tables(sections[0]);
    if (data.length !== 1 || data[0].length !== roster.length + 1 ||
        data[0][0].map(c => c.text).join('|') !== 'Rank|Model|Final account value|Return') {
      throw new Error('Changed Alpha Arena standings table');
    }
    const remaining = new Set(roster);
    let previous = Infinity;
    return data[0].slice(1).map((row, i) => {
      const [place, name, balance, pct] = row.map(c => c.text);
      if (row.length !== 4 || place !== String(i + 1) || !remaining.delete(name) ||
          !/^\$(?:0|[1-9]\d{0,2}(?:,\d{3})*)$/.test(balance) || !/^[+-]\d+\.\d{2}%$/.test(pct)) {
        throw new Error('Invalid Alpha Arena entrant or units');
      }
      const account = Number(balance.slice(1).replaceAll(',', ''));
      const score = Number(pct.slice(0, -1));
      // Check the reported return against the dollar column. Keep the published percentage as the score.
      if (!Number.isSafeInteger(account) || !Number.isFinite(score) || score > previous ||
          Math.abs(account - 10000 - score * 100) > 0.5) {
        throw new Error('Inconsistent Alpha Arena account or return');
      }
      previous = score;
      const model = name === 'Gemini 2.5 Pro' ? 'Gemini 2.5 Pro [snapshot unspecified]' : name;
      const setting = 'TradeRank.ai · Season 1 · Hyperliquid crypto perpetuals' +
        (name === 'Qwen 3 Max' ? '' : ' · highest available reasoning');
      return { model, score, date: '2025-11-03', setting, metrics: { rank: Number(place), account } };
    });
  },
};

export default board;
