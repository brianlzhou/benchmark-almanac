import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/mbzuai-oryx/agent-x';
const FEED = 'https://raw.githubusercontent.com/mbzuai-oryx/agent-x/main/README.md';
const pct = (v: number) => Math.round(v * 1000) / 10;

export default {
  benchmark: 'agent-x',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static paper leaderboard table in the official mbzuai-oryx Agent-X GitHub repository README.',
  headline: 'Full-chain goal completion accuracy (Goal_acc, %, GPT-4o judge) on Agent-X from the official repository README, with tool accuracy, factual accuracy, semantic accuracy, and lenient goal accuracy in stats.',
  aliases: {
    'Phi-4-VL-Instruct': 'phi-4-multimodal',
    'InternVL-2.5-8B': 'internvl2-5-8b',
    'Gemma-3-4B': 'gemma-3-4b',
    'InternVL-3-8B': 'internvl3-8b',
    'VideoLLaMA-3-7B': 'videollama3-7b',
    'Qwen-2.5-VL-7B': 'qwen2-5-vl-7b',
    'Pixtral-12B': 'pixtral-12b',
    'LLaMA-3.2-11B-Vision': 'llama-3-2-11b',
    'Kimi-VL-A3B-Thinking': 'kimi-vl-a3b-thinking',
    'OpenAI o4-mini': 'o4-mini',
  },
  stats: {
    toolAcc: { name: 'Tool accuracy', unit: '%', better: 'higher' },
    factAcc: { name: 'Factual accuracy', unit: '%', better: 'higher' },
    semAcc: { name: 'Semantic accuracy', unit: '%', better: 'higher' },
    goalAccLenient: { name: 'Lenient goal accuracy', unit: '%', better: 'higher' },
    toolAccStep: { name: 'Step-level tool accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = parseMdTables(md).find(
      (t) => /Ground/i.test(t[0]?.[1] ?? '') && /Goal/i.test(t[0]?.[8] ?? ''),
    );
    if (!tbl) throw new Error('agent-x: GPT-4o judge table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const goal = num(r[8]);
      if (!raw || goal === undefined || /^(?:Open|Closed)-source$/i.test(raw)) continue;
      const metrics: Record<string, number> = {};
      const ta = num(r[3]); if (ta !== undefined) metrics.toolAcc = pct(ta);
      const fa = num(r[4]); if (fa !== undefined) metrics.factAcc = pct(fa);
      const sa = num(r[7]); if (sa !== undefined) metrics.semAcc = pct(sa);
      const gl = num(r[9]); if (gl !== undefined) metrics.goalAccLenient = pct(gl);
      const ts = num(r[10]); if (ts !== undefined) metrics.toolAccStep = pct(ts);
      rows.push({ model: guardUndated(raw), score: pct(goal), metrics });
    }
    if (rows.length < 14) throw new Error(`agent-x: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
