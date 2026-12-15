// PTBench: personalized tool invocation benchmark across Tool Preference and Tool Parameterization.
// Reads the live overall.csv leaderboard from the official ustchyf/PTBench Hugging Face Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const URL = 'https://huggingface.co/spaces/ustchyf/PTBench';
const FEED = 'https://huggingface.co/spaces/ustchyf/PTBench/raw/main/content/overall.csv';

const UNDATED =
  /^gpt-4-turbo$|^gpt-4o$|^deepseek-v3$|^deepseek-r1$|^qwen-max$|^claude-3\.5-sonnet$/i;

function guardModel(raw: string): string {
  const s = raw.trim();
  return UNDATED.test(s) ? `${s} (snapshot unspecified)` : s;
}

const PCT_PARTS = [
  ['format', 'format', 'Format'],
  ['platform', 'platform', 'Platform'],
  ['query_param', 'queryParam', 'Query parameter'],
  ['profile_param', 'profileParam', 'Profile parameter'],
  ['tool name', 'toolName', 'Tool name'],
  ['tool param', 'toolParam', 'Tool parameter'],
  ['tool value', 'toolValue', 'Tool value'],
  ['trained', 'trained', 'Trained'],
  ['untrained', 'untrained', 'Untrained'],
] as const;

const board: Leaderboard = {
  benchmark: 'ptbench',
  url: URL,
  feed: FEED,
  terms: 'Public evaluation CSV published in the official ustchyf/PTBench Hugging Face Space.',
  aliases: {
    'DS-R1-Dis-Llama-8B': 'deepseek-r1-distill-llama-8b',
    'DS-R1-Dis-Qwen-7B': 'deepseek-r1-distill-qwen-7b',
  },
  parts: Object.fromEntries(PCT_PARTS.map(([, key, name]) => [key, { name, group: 'Dimension' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = parseCsv(await fetchText(FEED));
    const rows: LeaderboardRow[] = [];
    for (const r of csv) {
      const raw = (r['model'] ?? '').trim();
      const overall = Number(r['overall']);
      if (!raw || !Number.isFinite(overall)) continue;
      const metrics: Record<string, number> = {};
      for (const [col, key] of PCT_PARTS) {
        const v = Number(r[col]);
        if (Number.isFinite(v)) metrics[key] = Math.round(v * 10000) / 100;
      }
      rows.push({
        model: guardModel(raw),
        score: Math.round(overall * 10000) / 100,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`PTBench returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
