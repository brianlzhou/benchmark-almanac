import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseHtmlTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/YusenHou519/Phage-Bench';
const FEED = 'https://raw.githubusercontent.com/YusenHou519/Phage-Bench/master/README.md';

export default {
  benchmark: 'phagebench',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static paper evaluation table in the official YusenHou519 Phage-Bench GitHub repository README.',
  headline: 'Average accuracy (%) across five bacteriophage genomics tasks on PhageBench from the official repository README.',
  aliases: {
    'Qwen3-235b': 'qwen3-235b-a22b',
    'GPT-OSS-120b': 'gpt-oss-120b',
    'GPT-5.2': 'gpt-5-2',
    'Gemini-3-flash': 'gemini-3-flash',
    'Claude-sonnet-4.5': 'claude-sonnet-4-5',
    'Qwen3-max': 'qwen3-max',
  },
  parts: {
    identification: 'T1 Phage Identification',
    contamination: 'T2 Contamination',
    completeness: 'T3 Completeness',
    lifestyle: 'T4 Lifestyle',
    hostPrediction: 'T5 Host Prediction',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = parseHtmlTables(md).find((t) => /T1:\s*Phage/i.test(t[0]?.join(' ') ?? ''));
    if (!tbl) throw new Error('phagebench: HTML results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      if (r.length < 7) continue;
      const raw = (r[0] ?? '').trim();
      if (!raw || /^Random$/i.test(raw)) continue;
      const avg = num(r[6]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const t1 = num(r[1]); if (t1 !== undefined) metrics.identification = t1;
      const t2 = num(r[2]); if (t2 !== undefined) metrics.contamination = t2;
      const t3 = num(r[3]); if (t3 !== undefined) metrics.completeness = t3;
      const t4 = num(r[4]); if (t4 !== undefined) metrics.lifestyle = t4;
      const t5 = num(r[5]); if (t5 !== undefined) metrics.hostPrediction = t5;
      rows.push({ model: guardUndated(raw), score: avg, metrics });
    }
    if (rows.length < 8) throw new Error(`phagebench: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
