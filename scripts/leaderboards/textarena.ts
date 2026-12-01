// TextArena: competitive text games leaderboard backed by TextArena's public Supabase RPC.
// Reads the public anon key from the leaderboard page chunk (as text, never executed) and queries Balanced Subset standings.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText } from '../lib/util.ts';

const PAGE = 'https://textarena.ai/';
const BOARD_PAGE = 'https://textarena.ai/leaderboard';
const FEED = 'https://fvorekucgyfzxckhamrh.supabase.co/rest/v1/rpc/get_leaderboard_from_mv_trueskill_humans_models';

interface TaRow {
  model_name?: string;
  human_id?: number;
  trueskill?: number;
  trueskill_sd?: number;
  games_played?: number;
  win_rate?: number;
  wins?: number;
  draws?: number;
  losses?: number;
  avg_time?: number;
  is_standard?: boolean;
}

const board: Leaderboard = {
  benchmark: 'textarena',
  url: PAGE,
  feed: FEED,
  terms: 'Public TextArena leaderboard backed by an MIT-licensed repository; textarena.ai returns 404 for robots.txt.',
  headline: 'TextArena ranks models by TrueSkill rating (stored in stats). The headline here is win rate (%) to match the benchmark\'s percentage unit.',
  aliases: {
    'amazon/nova-pro-v1': 'amazon-nova-pro',
    'amazon/nova-lite-v1': 'amazon-nova-lite',
    'amazon/nova-micro-v1': 'amazon-nova-micro',
    'qwen/qwen2.5-32b-instruct': 'qwen2-5-32b',
    'meta-llama/llama-3.2-3b-instruct': 'llama-3-2-3b',
    'meta-llama/llama-3.2-1b-instruct': 'llama-3-2-1b',
    'google/gemini-2.0-flash-lite-001': 'gemini-2-0-flash-lite',
  },
  stats: {
    trueskill: { name: 'TrueSkill rating', unit: 'rating', better: 'higher' },
    gamesPlayed: { name: 'Games played', unit: 'count' },
    wins: { name: 'Wins', unit: 'count', better: 'higher' },
    draws: { name: 'Draws', unit: 'count' },
    losses: { name: 'Losses', unit: 'count', better: 'lower' },
    avgTimeSeconds: { name: 'Mean move time', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(BOARD_PAGE);
    const scripts = [...new Set([...html.matchAll(/src="([^"]+\.js[^"]*)"/g)].map((m) => m[1]))];
    const ordered = [
      ...scripts.filter((s) => s.includes('leaderboard')),
      ...scripts.filter((s) => !s.includes('leaderboard')),
    ];
    let anonKey: string | undefined;
    for (const s of ordered) {
      const js = await fetchText(new URL(s, PAGE).href).catch(() => '');
      const hit = js.match(/eyJ[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{20,}/)?.[0];
      if (hit) {
        anonKey = hit;
        break;
      }
    }
    if (!anonKey) throw new Error('TextArena public Supabase key not found');

    let data: TaRow[] | undefined;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetchJson<TaRow[]>(FEED, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            apikey: anonKey,
            authorization: `Bearer ${anonKey}`,
          },
          body: JSON.stringify({ skill_subset: 'Balanced Subset' }),
        });
        if (Array.isArray(res)) {
          data = res;
          break;
        }
      } catch (e) {
        if (attempt === 2) throw e;
        await new Promise((r) => setTimeout(r, 1200));
      }
    }
    if (!data || data.length < 10) throw new Error(`TextArena: only ${data?.length ?? 0} rows`);

    const rows: LeaderboardRow[] = [];
    for (const r of data) {
      if (r.human_id && r.human_id !== 0) continue;
      if (!r.model_name || typeof r.win_rate !== 'number' || !Number.isFinite(r.win_rate)) continue;
      const metrics: Record<string, number> = {};
      if (typeof r.trueskill === 'number' && Number.isFinite(r.trueskill)) metrics.trueskill = Number(r.trueskill.toFixed(2));
      if (typeof r.games_played === 'number') metrics.gamesPlayed = r.games_played;
      if (typeof r.wins === 'number') metrics.wins = r.wins;
      if (typeof r.draws === 'number') metrics.draws = r.draws;
      if (typeof r.losses === 'number') metrics.losses = r.losses;
      if (typeof r.avg_time === 'number' && Number.isFinite(r.avg_time)) metrics.avgTimeSeconds = Number(r.avg_time.toFixed(2));
      rows.push({
        model: r.model_name,
        setting: 'Balanced Subset',
        score: Number((r.win_rate * 100).toFixed(2)),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`TextArena: only ${rows.length} model rows`);
    return rows;
  },
};

export default board;
