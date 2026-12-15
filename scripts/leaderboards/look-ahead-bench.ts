// Look-Ahead-Bench: measures point-in-time financial skill versus lookahead bias across temporal market regimes.
// Statically parses the leaderboard array from the live Vite bundle linked from lookaheadbench.com.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';

const PAGE = 'https://www.lookaheadbench.com';

interface LookAheadEntry {
  id: string;
  name: string;
  alphaDecay: number;
  license?: string;
}

const board: Leaderboard = {
  benchmark: 'look-ahead-bench',
  url: PAGE,
  feed: `${PAGE} (embedded rankings array in live Vite bundle)`,
  headline: 'Signed Alpha Decay (P2 Alpha minus P1 Alpha, %), where higher values indicate less out-of-sample degradation and negative values indicate lookahead bias.',
  terms: 'Public leaderboard published by the Look-Ahead-Bench authors at lookaheadbench.com.',
  aliases: {
    'DeepSeek 3.2': 'deepseek-v3-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const scriptSrc = html.match(/<script[^>]+src="([^"]*\/assets\/index-[^"]+\.js)"/i)?.[1];
    if (!scriptSrc) throw new Error('Look-Ahead-Bench JS bundle tag not found');
    const js = await fetchText(new URL(scriptSrc, PAGE).href);

    const anchor = js.indexOf('alphaDecay:');
    if (anchor < 0) throw new Error('Look-Ahead-Bench alphaDecay array not found');
    const arrStart = js.lastIndexOf('[{', anchor);
    if (arrStart < 0) throw new Error('Look-Ahead-Bench array start not found');
    const rawSlice = js.slice(arrStart, arrStart + 4000).replace(/([:,[])(\.\d+)/g, '$10$2');
    const items = jsLiteral<LookAheadEntry[]>(rawSlice, 0);
    if (!Array.isArray(items) || items.length < 4) {
      throw new Error(`Look-Ahead-Bench returned too few entries: ${items?.length ?? 0}`);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of items) {
      if (!r.name || typeof r.alphaDecay !== 'number' || !Number.isFinite(r.alphaDecay)) continue;
      const isProp = /^proprietary$/i.test(r.license ?? '');
      rows.push({
        model: r.name.trim(),
        score: r.alphaDecay,
        ...(r.license ? { open: !isProp } : {}),
        ...(r.license && !isProp ? { license: r.license } : {}),
      });
    }
    return rows;
  },
};

export default board;
