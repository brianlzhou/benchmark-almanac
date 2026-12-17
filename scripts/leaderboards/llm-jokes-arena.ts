// LLM Jokes Arena: blind crowdsourced humor Elo leaderboard from llm-jokes-arena.com/leaderboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAt, nextFlight } from '../lib/html.ts';
import { guardModelSnapshot } from '../lib/boards/lb-w2-news-snapshot.ts';

const URL = 'https://www.llm-jokes-arena.com/leaderboard';

interface JokeModel {
  id: string;
  name?: string;
  rating: number;
  wins?: number;
  battles?: number;
  both_funny?: number;
  prompt_price_per_m?: number;
  completion_price_per_m?: number;
}

const board: Leaderboard = {
  benchmark: 'llm-jokes-arena',
  url: URL,
  feed: URL,
  terms: 'LLM Jokes Arena prohibits automated traffic in section 3 of https://www.llm-jokes-arena.com/terms. We paused updates and kept the last results.',
  aliases: {
    'deepseek-chat-v3.1': 'deepseek-v3-1',
  },
  stats: {
    wins: { name: 'Wins', unit: 'count', better: 'higher', note: 'Head-to-head blind humor votes won.' },
    bothFunny: { name: 'Both funny votes', unit: 'count', better: 'higher', note: 'Votes where the judge marked both jokes funny.' },
    priceIn: { name: 'Input price', unit: 'usd-per-mtok', better: 'lower' },
    priceOut: { name: 'Output price', unit: 'usd-per-mtok', better: 'lower' },
  },

  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const flight = nextFlight(html);
    const marker = flight.indexOf('"both_funny":');
    if (marker < 0) throw new Error('LLM Jokes Arena leaderboard payload not found in page');
    const arrStart = flight.lastIndexOf('[{"id":', marker);
    if (arrStart < 0) throw new Error('LLM Jokes Arena model array start not found');
    const entries = jsonAt<JokeModel[]>(flight, arrStart);

    const hasDated4oMini = entries.some((m) => /(?:^|\/)gpt-4o-mini-2024-07-18$/i.test(m.id ?? ''));
    const rows: LeaderboardRow[] = [];
    for (const m of entries) {
      if (!m.id || typeof m.rating !== 'number' || !Number.isFinite(m.rating)) continue;
      // Strip provider prefix from id (e.g. "anthropic/claude-opus-5.5") and guard undated ambiguous families.
      let rawName = (m.id.includes('/') ? m.id.slice(m.id.indexOf('/') + 1) : m.id).trim();
      let setting: string | undefined;
      if (/^gemini-3\.1-flash-lite-preview$/i.test(rawName)) {
        rawName = 'gemini-3.1-flash-lite';
        setting = 'preview';
      } else if (/^qwen3\.5-plus-02-15$/i.test(rawName)) {
        rawName = 'qwen3.5-plus';
        setting = '2026-02-15';
      } else if (/^qwen3\.5-plus-20260420$/i.test(rawName)) {
        rawName = 'qwen3.5-plus';
        setting = '2026-04-20';
      }
      let model = guardModelSnapshot(rawName);
      if (/^qwen-plus$/i.test(rawName)) {
        model = 'qwen-plus (snapshot unspecified)';
      } else if (/^qwen-plus-2025-07-28$/i.test(rawName)) {
        model = 'qwen-plus-2025-07-28 (jul-2025)';
      } else if (hasDated4oMini && /^gpt-4o-mini$/i.test(rawName)) {
        model = 'gpt-4o-mini (undated)';
      }
      const metrics: Record<string, number> = {};
      if (typeof m.wins === 'number' && Number.isFinite(m.wins)) metrics.wins = m.wins;
      if (typeof m.both_funny === 'number' && Number.isFinite(m.both_funny)) metrics.bothFunny = m.both_funny;
      if (typeof m.prompt_price_per_m === 'number' && m.prompt_price_per_m > 0) metrics.priceIn = m.prompt_price_per_m;
      if (typeof m.completion_price_per_m === 'number' && m.completion_price_per_m > 0) metrics.priceOut = m.completion_price_per_m;

      rows.push({
        model,
        score: m.rating,
        ...(setting ? { setting } : {}),
        ...(typeof m.battles === 'number' && m.battles > 0 ? { trials: Math.round(m.battles) } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return rows;
  },
};

export default board;
