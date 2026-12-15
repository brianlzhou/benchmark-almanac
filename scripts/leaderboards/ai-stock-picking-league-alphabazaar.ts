// AI Stock-Picking League (Alpha Bazaar): daily paper-trading league scored by average return per trade (%).
// Reads the server-rendered standings table at alphabazaar.ai/league and keeps ranked bots with at least five
// scored trades. Alpha Bazaar house strategy bots are tagged under a system harness so only standalone model
// runs count toward bare model scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num, text } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://www.alphabazaar.ai/league';

const board: Leaderboard = {
  benchmark: 'ai-stock-picking-league-alphabazaar',
  url: PAGE,
  feed: `${PAGE} (server-rendered standings table)`,
  terms: 'Public standings page on Alpha Bazaar. Robots.txt explicitly permits crawling /league for all user agents.',
  harnesses: 'system',
  reference: ['Alpha Bazaar League'],
  notModels: /^(?:monkey baseline|momentum rules baseline|spy hold baseline)$/i,
  stats: {
    vsSpy: { name: 'Return vs SPY', unit: '%', better: 'higher' },
    winRate: { name: 'Win Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const t = tables(html).find((rows) => rows[0]?.some((c) => /Avg\s*\/\s*trade/i.test(c.text)));
    if (!t) throw new Error('Alpha Bazaar league table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const rankText = r[0]?.text.trim() ?? '';
      // Only include officially ranked bots (numeric rank, >= 5 scored trades).
      if (!/^\d+$/.test(rankText)) continue;
      const botCell = r[1];
      if (!botCell) continue;
      const avgReturn = num(r[2]?.text);
      if (avgReturn === undefined) continue;
      const vsSpy = num(r[3]?.text);
      const winRate = num(r[4]?.text);
      const scoredMatch = r[5]?.text.match(/(\d+)\s+scored/i);
      const trials = scoredMatch ? Number(scoredMatch[1]) : undefined;
      const isHouse = /\bHouse\b/.test(botCell.text);
      // Extract the bot's display name from the anchor or first prominent text node, and exact model slug when shown.
      const linkMatch = botCell.html.match(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      const linkHref = linkMatch?.[1];
      const displayName = linkMatch ? text(linkMatch[2]) : botCell.text.replace(/\s*Run log$/i, '').trim();
      const slugMatch = botCell.text.match(/\b([a-z0-9][a-z0-9._-]*\/[a-z0-9._-]+(?::free)?|gemini-[0-9.a-z-]+|gemma-[0-9.a-z-]+)\b/i);
      const rawSlug = slugMatch?.[1]?.replace(/:free$/i, '');
      const model = isHouse ? displayName : guardSnapshot(rawSlug || displayName);
      if (!model) continue;
      const metrics: Record<string, number> = {};
      if (vsSpy !== undefined) metrics.vsSpy = vsSpy;
      if (winRate !== undefined) metrics.winRate = winRate;
      const link = linkHref ? new URL(linkHref, PAGE).href : undefined;
      rows.push({
        model,
        score: avgReturn,
        harness: isHouse ? 'Alpha Bazaar House' : 'Alpha Bazaar League',
        trials,
        link,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`AI Stock-Picking League expected >= 5 ranked rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
