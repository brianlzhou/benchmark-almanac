import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, guardSnapshot } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://pritamqu.github.io/VCRBench/';
const FEED = 'https://pritamsarkar.com/VCRBench/';

function normalizeVcrModel(name: string): string {
  const m = name.trim();
  if (/gpt-4o-2024-11-20/i.test(m)) return 'gpt-4o-2024-11-20';
  if (/gemini-1\.5-pro/i.test(m)) return 'Gemini-1.5-Pro (snapshot unspecified)';
  if (/gemini-2\.0-flash-thinking/i.test(m)) return 'Gemini-2.0-Flash-Thinking (snapshot unspecified)';
  return guardSnapshot(m);
}

const board: Leaderboard = {
  benchmark: 'vcrbench-causal',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on their project site whose robots.txt permits automated reading.',
  aliases: {
    'MiniCPM-o-V 2.6-7B': 'minicpm-o-2-6',
    'Qwen2.5-VL-Instruct-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-Instruct-72B': 'qwen2-5-vl-72b',
  },
  stats: {
    step_acc: { name: 'Step Accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(FEED);
    const secIdx = html.indexOf('id="leaderboard"');
    if (secIdx < 0) throw new Error('VCRBench leaderboard section not found');
    const sec = html.slice(secIdx);
    const table = tables(sec).find((t) => t[0]?.some((c) => /Step Acc/i.test(c.text)));
    if (!table) throw new Error('VCRBench leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      if (r.length < 4) continue;
      const rawName = cleanModelName(r[0].text);
      const score = num(r[2]?.text);
      if (!rawName || score === undefined) continue;

      const metrics: Record<string, number> = {};
      const stepAcc = num(r[3]?.text);
      if (stepAcc !== undefined) metrics.step_acc = stepAcc;

      const row: LeaderboardRow = {
        model: normalizeVcrModel(rawName),
        score,
        metrics,
      };
      const frames = r[1]?.text.trim();
      if (frames) row.setting = /^\d+$/.test(frames) ? `${frames} frames` : frames;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No VCRBench rows parsed');
    return rows;
  },
};

export default board;
