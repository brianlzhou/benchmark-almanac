// KoLA: official Season 1 complete 19-task leaderboard API at kola.xlore.cn/kola/api/v1/season/score/S1/6/1.
// Headline score follows THU-KEG/KoLA/analyse/unify.py: equal mean of the four cognitive-level averages (Levels 1 to 4).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://kola.xlore.cn';
const FEED = 'https://kola.xlore.cn/kola/api/v1/season/score/S1/6/1';

interface KolaEntry {
  season_score?: Record<string, number>;
  model_info?: { model?: string; parameter?: string };
}

const board: Leaderboard = {
  benchmark: 'kola',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard API published by THU-KEG at kola.xlore.cn (no robots.txt restrictions). Retain attribution and follow upstream repository terms.',
  headline: 'Mean of the four cognitive-level averages (Knowledge Memorization, Understanding, Applying, and Creating) across all 19 Season 1 tasks.',
  aliases: {
    'llama-65b-hf': 'llama-65b',
  },
  parts: {
    level1: { name: 'Level 1: Memorization', group: 'Cognitive level' },
    level2: { name: 'Level 2: Understanding', group: 'Cognitive level' },
    level3: { name: 'Level 3: Applying', group: 'Cognitive level' },
    level4: { name: 'Level 4: Creating', group: 'Cognitive level' },
  },
  async fetch() {
    const resp = await fetchJson<{ data?: KolaEntry[] }>(FEED);
    const list = resp.data ?? [];
    if (!list.length) throw new Error('KoLA: empty season score data');

    const rows: LeaderboardRow[] = [];
    for (const item of list) {
      const raw = item.model_info?.model?.trim();
      const sc = item.season_score;
      if (!raw || !sc) continue;
      const levels: number[] = [];
      const metrics: Record<string, number> = {};
      for (let lv = 1; lv <= 4; lv++) {
        const vals = Object.entries(sc)
          .filter(([k, v]) => k.startsWith(`${lv}-`) && typeof v === 'number')
          .map(([, v]) => v);
        if (!vals.length) continue;
        const m = vals.reduce((a, b) => a + b, 0) / vals.length;
        levels.push(m);
        metrics[`level${lv}`] = round(m);
      }
      if (levels.length < 4) continue;
      const pm = item.model_info?.parameter?.match(/(\d+(?:\.\d+)?)\s*B/i);
      const params = pm ? Number(pm[1]) : undefined;
      rows.push({
        model: guardSnapshot(raw),
        ...(params !== undefined ? { params } : {}),
        score: round(levels.reduce((a, b) => a + b, 0) / 4),
        metrics,
      });
    }
    if (!rows.length) throw new Error('KoLA: no valid rows');
    return rows;
  },
};

export default board;
