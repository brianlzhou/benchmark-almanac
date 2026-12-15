import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/ccyydd/SSI-Bench';
const FEED = 'https://raw.githubusercontent.com/ccyydd/SSI-Bench/main/README.md';

export default {
  benchmark: 'ssi-bench',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static paper evaluation table in the official ccyydd SSI-Bench GitHub repository README.',
  headline: 'Average structure-centric 3D spatial reasoning accuracy (%) on SSI-Bench from the official repository README.',
  aliases: {
    'Gemini-3-Flash': 'gemini-3-flash',
    'Gemini-3-Pro': 'gemini-3-pro',
    'GPT-5.2': 'gpt-5-2',
    'GPT-5 mini': 'gpt-5-mini',
    'Seed-1.8': 'seed-1-8',
    'GPT-4.1': 'gpt-4-1',
    'GLM-4.6V': 'glm-4-6v',
    'Qwen3-VL-235B-A22B': 'qwen3-vl-235b-a22b-instruct',
    'GLM-4.5V': 'glm-4-5v',
    'GLM-4.6V-Flash': 'glm-4-6v-flash',
    'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-4B': 'qwen3-vl-4b-instruct',
    'Qwen3-VL-2B': 'qwen3-vl-2b-instruct',
    'InternVL3.5-30B-A3B': 'internvl3-5-30b-a3b',
    'Qwen3-VL-30B-A3B': 'qwen3-vl-30b-a3b-instruct',
    'Llama-4-Scout-17B-16E': 'llama-4-scout',
    'Gemma-3-27B': 'gemma-3-27b',
    'InternVL3.5-8B': 'internvl3-5-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = parseMdTables(md).find(
      (t) => /^Model$/i.test(t[0]?.[0] ?? '') && /Avg\.\s*\(%\)/i.test(t[0]?.[1] ?? ''),
    );
    if (!tbl) throw new Error('ssi-bench: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const score = num(r[1]);
      if (!raw || score === undefined || /human|random/i.test(raw)) continue;
      rows.push({ model: guardUndated(raw), score });
    }
    if (rows.length < 25) throw new Error(`ssi-bench: expected >=25 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
