import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/SEE-AI-Lab/crystal';
const FEED = 'https://raw.githubusercontent.com/SEE-AI-Lab/crystal/main/README.md';

export default {
  benchmark: 'crystal-multimodal',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static paper results table in the official CRYSTAL GitHub repository README (SEE-AI-Lab).',
  headline: 'Final-answer accuracy (%) on CRYSTAL from the official repository README, with step-level Match F1, Precision, and Recall in stats.',
  aliases: {
    'GPT-5': 'gpt-5',
    'GPT-5-mini': 'gpt-5-mini',
    'GPT-5.2 Instant': 'gpt-5-2-instant',
    'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-32B': 'qwen3-vl-32b-instruct',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
    'Qwen3-VL-2B': 'qwen3-vl-2b-instruct',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'InternVL3.5-8B': 'internvl3-5-8b',
    'InternVL3.5-38B': 'internvl3-5-38b',
    'InternVL3.5-4B': 'internvl3-5-4b',
    'Gemma3-12B': 'gemma-3-12b',
  },
  stats: {
    matchF1: { name: 'Step-level Match F1', unit: 'score', better: 'higher' },
    precision: { name: 'Step-level Precision', unit: 'score', better: 'higher' },
    recall: { name: 'Step-level Recall', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = parseMdTables(md).find((t) => /Match F1/i.test(t[0]?.[3] ?? '') && /Accuracy/i.test(t[0]?.[2] ?? ''));
    if (!tbl) throw new Error('crystal-multimodal: results table not found');
    if (tbl[0]?.[1] !== 'Params') throw new Error('crystal-multimodal: missing Params column');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const acc = num(r[2]);
      if (!raw || acc === undefined) continue;
      const metrics: Record<string, number> = {};
      const f1 = num(r[3]); if (f1 !== undefined) metrics.matchF1 = f1;
      const p = num(r[4]); if (p !== undefined) metrics.precision = p;
      const rec = num(r[5]); if (rec !== undefined) metrics.recall = rec;
      const size = /^(\d+(?:\.\d+)?)B$/.exec(r[1]);
      if (!size && r[1] !== 'n/a') throw new Error('crystal-multimodal: unexpected parameter unit');
      rows.push({ model: guardUndated(raw), score: acc, metrics, ...(size ? { params: Number(size[1]) } : {}) });
    }
    if (rows.length < 15) throw new Error(`crystal-multimodal: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
