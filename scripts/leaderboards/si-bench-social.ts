import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.23182';

const MODEL_MAP: Record<string, string> = {
  'Claude-4-Opus': 'Claude Opus 4',
  'Claude-4-Sonnet': 'Claude Sonnet 4',
  'Qwen-2.5-Max': 'Qwen2.5-Max',
};

export default {
  benchmark: 'si-bench-social',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SI-Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline: 'Social dialogue reply quality score (0 to 10 scale) under direct and Chain-of-Thought (CoT) prompting on SI-Bench from Table 1, with the five social reasoning process dimensions in parts and CoT win rate in stats.',
  parts: {
    motivation: { name: 'Motivation', group: 'Social Reasoning Process' },
    cause: { name: 'Cause', group: 'Social Reasoning Process' },
    emotionalAttitude: { name: 'Emotional Attitude', group: 'Social Reasoning Process' },
    socialIntention: { name: 'Social Intention', group: 'Social Reasoning Process' },
    commStrategy: { name: 'Communicative Strategy', group: 'Social Reasoning Process' },
  },
  stats: {
    cotWinRate: { name: 'CoT Win Rate vs Direct', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1:/i.test(x.caption) && /Human and LLMs performance/i.test(x.caption));
    if (!t) throw new Error('si-bench-social: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const cotReply = firstNum(r[6]);
      const directReply = firstNum(r[7]);
      if (cotReply === undefined || directReply === undefined) continue;
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      const cotMetrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['motivation', 1], ['cause', 2], ['emotionalAttitude', 3],
        ['socialIntention', 4], ['commStrategy', 5], ['cotWinRate', 8],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) cotMetrics[k] = round(v, 2);
      }
      rows.push({
        model,
        setting: 'CoT',
        score: round(cotReply, 2),
        metrics: cotMetrics,
      });
      rows.push({
        model,
        setting: 'direct',
        score: round(directReply, 2),
      });
    }
    if (rows.length < 14) throw new Error(`si-bench-social: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
