// Chess LLM Benchmark (lightnesscaster): joint Elo fitted to Lichess Classical anchors from chessbenchllm.onrender.com.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, text } from '../lib/html.ts';
import { guardModelSnapshot, toIsoDay } from '../lib/boards/lb-w2-news-snapshot.ts';

const URL = 'https://chessbenchllm.onrender.com/';
const SETTING_RE = /\s*\(([^)]+)\)\s*$/;

const board: Leaderboard = {
  benchmark: 'chess-llm-benchmark-lightnesscaster',
  url: URL,
  feed: URL,
  terms: 'The benchmark authors publish this public leaderboard page with no robots.txt restrictions. Their site terms apply.',
  costPer: 'task',
  notModels: /^(?:eubos|maia-\d+|random-bot|survival-bot|leela-.*|stockfish-.*)$/i,
  aliases: {
    'deepseek-chat-v3-0324': 'deepseek-v3-mar-2025',
    'deepseek-chat-v3.1': 'deepseek-v3-1',
    'gemini-2.0-flash-001': 'gemini-2-0-flash-feb-2025',
  },
  stats: {
    legalMoveRate: { name: 'Legal move rate', unit: '%', better: 'higher', note: 'Share of generated chess moves that are legal.' },
    fideEstimate: { name: 'FIDE estimate', unit: 'elo', better: 'higher', note: 'Estimated equivalent FIDE rating mapped from Lichess Classical Elo.' },
  },

  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const rows: LeaderboardRow[] = [];
    const trRe = /<tr\b([^>]*)>([\s\S]*?)<\/tr>/gi;
    for (const m of html.matchAll(trRe)) {
      const attrs = m[1];
      const cls = attrs.match(/\bclass="([^"]*)"/i)?.[1] ?? '';
      if (/\banchor\b/i.test(cls)) continue;
      const rawId = attrs.match(/\bdata-player-id="([^"]+)"/i)?.[1]?.trim();
      const rating = num(attrs.match(/\bdata-rating="([^"]+)"/i)?.[1]);
      if (!rawId || rating === undefined) continue;

      const legalRaw = num(attrs.match(/\bdata-legal="([^"]+)"/i)?.[1]);
      const releasedTs = num(attrs.match(/\bdata-released="([^"]+)"/i)?.[1]);
      const costRaw = num(attrs.match(/\bdata-cost="([^"]+)"/i)?.[1]);

      const tds = [...m[2].matchAll(/<td\b([^>]*)>([\s\S]*?)<\/td>/gi)].map((c) => ({
        cls: c[1].match(/\bclass="([^"]*)"/i)?.[1] ?? '',
        text: text(c[2]),
      }));
      const cell = (name: string) => tds.find((c) => c.cls.split(/\s+/).includes(name))?.text;

      const ciText = cell('ci') ?? '';
      const ciMatch = ciText.match(/(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)/);
      const low = ciMatch ? Number(ciMatch[1]) : undefined;
      const high = ciMatch ? Number(ciMatch[2]) : undefined;
      const games = num(cell('games'));
      const fide = num(cell('fide'));

      let baseName = rawId;
      let setting: string | undefined;
      const sm = baseName.match(SETTING_RE);
      if (sm) {
        setting = sm[1].trim().toLowerCase();
        baseName = baseName.slice(0, sm.index).trim();
      }
      const releasedDay = releasedTs && releasedTs > 0 ? toIsoDay(releasedTs) : undefined;
      // 2022-11-30 is ChatGPT's launch date rather than a pinned gpt-3.5-turbo checkpoint date.
      const pinnedDay = /^gpt-3\.5-turbo$/i.test(baseName) && releasedDay === '2022-11-30' ? undefined : releasedDay;
      const model = guardModelSnapshot(baseName, pinnedDay);

      const metrics: Record<string, number> = {};
      if (legalRaw !== undefined && legalRaw >= 0) metrics.legalMoveRate = legalRaw <= 1 ? legalRaw * 100 : legalRaw;
      if (fide !== undefined && fide > 0) metrics.fideEstimate = fide;

      rows.push({
        model,
        score: rating,
        ...(setting ? { setting } : {}),
        ...(games && games > 0 ? { trials: Math.round(games) } : {}),
        ...(low !== undefined && high !== undefined && low < high ? { low, high } : {}),
        ...(costRaw !== undefined && costRaw > 0 ? { cost: costRaw } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return rows;
  },
};

export default board;
