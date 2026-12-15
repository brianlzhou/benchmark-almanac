// FAMMA: official release v2501 leaderboard JSON at famma-bench.github.io/famma/configs/release_v2501/leaderboard.json.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { cleanModel, guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://famma-bench.github.io/famma/';
const FEED = 'https://famma-bench.github.io/famma/configs/release_v2501/leaderboard.json';

interface FammaSection {
  overall_acc?: number;
  overall_acc_by_difficulty?: Record<string, number>;
  overall_acc_by_language?: Record<string, number>;
}
interface FammaEntry {
  info?: { name?: string; link?: string };
  arithmetic?: FammaSection;
  no_arithmetic?: FammaSection;
  consolidated?: FammaSection;
}

const board: Leaderboard = {
  benchmark: 'famma',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard JSON published by the FAMMA authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  aliases: {
    'GPT-o1': 'o1',
    'GPT-o1-mini': 'o1-mini',
    'Qwen-QwQ-32B': 'qwq-32b',
  },
  parts: {
    arithmetic: { name: 'Arithmetic', group: 'Type' },
    non_arithmetic: { name: 'Non-arithmetic', group: 'Type' },
    easy: { name: 'Easy', group: 'Difficulty' },
    medium: { name: 'Medium', group: 'Difficulty' },
    hard: { name: 'Hard', group: 'Difficulty' },
    english: { name: 'English', group: 'Language' },
    chinese: { name: 'Chinese', group: 'Language' },
    french: { name: 'French', group: 'Language' },
  },
  async fetch() {
    const data = await fetchJson<{ leaderboardData?: FammaEntry[] }>(FEED);
    const list = data.leaderboardData ?? [];
    if (!list.length) throw new Error('FAMMA: empty leaderboardData');

    const rows: LeaderboardRow[] = [];
    for (const e of list) {
      const rawName = cleanModel(e.info?.name ?? '');
      const overall = e.consolidated?.overall_acc;
      if (!rawName || typeof overall !== 'number') continue;

      let modelName = rawName;
      let setting: string | undefined;
      if (/^PoT\s*\+\s*/i.test(modelName)) {
        setting = 'Program of Thought';
        modelName = modelName.replace(/^PoT\s*\+\s*/i, '').trim();
      }
      const metrics: Record<string, number> = {};
      if (typeof e.arithmetic?.overall_acc === 'number') metrics.arithmetic = round(e.arithmetic.overall_acc * 100);
      if (typeof e.no_arithmetic?.overall_acc === 'number') {
        metrics.non_arithmetic = round(e.no_arithmetic.overall_acc * 100);
      }
      for (const d of ['easy', 'medium', 'hard'] as const) {
        const v = e.consolidated?.overall_acc_by_difficulty?.[d];
        if (typeof v === 'number') metrics[d] = round(v * 100);
      }
      for (const lang of ['english', 'chinese', 'french'] as const) {
        const v = e.consolidated?.overall_acc_by_language?.[lang];
        if (typeof v === 'number') metrics[lang] = round(v * 100);
      }
      rows.push({
        model: guardSnapshot(modelName),
        ...(setting ? { setting } : {}),
        score: round(overall * 100),
        metrics,
      });
    }
    if (!rows.length) throw new Error('FAMMA: no valid rows');
    return rows;
  },
};

export default board;
