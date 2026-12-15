// CodeIF: official leaderboard data from lin-rany/codeif.github.io (Complete Satisfaction, CS, as 0-100%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://lin-rany.github.io/codeif.github.io/leaderboard.html';
const FEED = 'https://raw.githubusercontent.com/lin-rany/codeif.github.io/master/src/mocks/model_raw_data.json';

interface CodeIfFeed {
  performances?: Record<string, string | number>[];
  models?: { model_name: string; model_repr: string }[];
}

const board: Leaderboard = {
  benchmark: 'codeif',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard data published by the CodeIF authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  aliases: {
    'Claude-3-5-Sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'Gemini-2.0-Flash-Exp': 'gemini-2-0-flash-dec-2024',
  },
  parts: {
    easy: { name: 'Easy', group: 'Difficulty' },
    hard: { name: 'Hard', group: 'Difficulty' },
  },
  stats: {
    ss: { name: 'Soft satisfaction', unit: '%', better: 'higher' },
    rs: { name: 'Relaxed satisfaction', unit: '%', better: 'higher' },
    ccs: { name: 'Consistent constraint satisfaction', unit: '%', better: 'higher' },
  },
  async fetch() {
    const data = await fetchJson<CodeIfFeed>(FEED);
    const perfs = data.performances ?? [];
    if (!perfs.length) throw new Error('CodeIF: empty performances list');

    const nameByRepr = new Map((data.models ?? []).map((m) => [m.model_repr, m.model_name]));
    const numOf = (v: string | number | undefined) => {
      if (v === undefined || v === null || v === '') return undefined;
      const n = Number(v);
      return Number.isFinite(n) ? n : undefined;
    };

    const rows: LeaderboardRow[] = [];
    for (const p of perfs) {
      const repr = String(p.model ?? '');
      const cs = numOf(p.full_CS);
      if (!repr || cs === undefined) continue;
      const rawDisplay = nameByRepr.get(repr) ?? repr;
      // Disambiguate base Llama-3.1-8B from Llama-3.1-8B-Instruct (both map to llama-3-1-8b in models.json).
      const display = rawDisplay === 'Llama-3.1-8B' ? 'Llama-3.1-8B (base)' : rawDisplay;
      const metrics: Record<string, number> = {};
      const easy = numOf(p.easy_CS);
      const hard = numOf(p.hard_CS);
      const ss = numOf(p.full_SS);
      const rs = numOf(p.full_RS);
      const ccs = numOf(p.full_CCS);
      if (easy !== undefined) metrics.easy = round(easy * 100);
      if (hard !== undefined) metrics.hard = round(hard * 100);
      if (ss !== undefined) metrics.ss = round(ss * 100);
      if (rs !== undefined) metrics.rs = round(rs * 100);
      if (ccs !== undefined) metrics.ccs = round(ccs * 100);
      rows.push({
        model: guardSnapshot(display),
        score: round(cs * 100),
        metrics,
      });
    }
    if (!rows.length) throw new Error('CodeIF: no valid rows');
    return rows;
  },
};

export default board;
