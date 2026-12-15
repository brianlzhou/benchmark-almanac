// The source reports no overall score. The headline is the plain mean of the 2 internal test subsets (WER %), computed by this importer.
// Reads the Kimi-ASR Internal Testset section from the official MoonshotAI/Kimi-Audio-Evalkit LEADERBOARD.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/MoonshotAI/Kimi-Audio-Evalkit/HEAD/LEADERBOARD.md';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'kimi-asr-internal-moonshot',
  url: 'https://github.com/MoonshotAI/Kimi-Audio-Evalkit/blob/main/LEADERBOARD.md',
  feed: FEED,
  terms: 'Public leaderboard published by Moonshot AI in the MoonshotAI/Kimi-Audio-Evalkit repository on GitHub.',
  aliases: {
    'Qwen2.5-Omni': 'qwen2-5-omni-7b',
  },
  headline: 'The leaderboard reports two internal ASR test subsets separately, so this is the plain mean word error rate of both subsets.',
  parts: {
    subset1: { name: 'Subset 1 WER', unit: '%', better: 'lower' },
    subset2: { name: 'Subset 2 WER', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const source = await fetchText(FEED);
    const t = tables(source).find((tbl) => tbl.some((r) => r.some((c) => c.text.includes('Kimi-ASR Internal Testset'))));
    if (!t) throw new Error('Kimi-ASR Internal Testset table missing');
    const rows: LeaderboardRow[] = [];
    let active = false;
    for (const r of t) {
      if (r.length === 3) active = r[0].text.includes('Kimi-ASR Internal Testset');
      if (!active) continue;
      const model = r[r.length - 2]?.text.trim();
      const parts = (r[r.length - 1]?.text ?? '').split('|').map((v) => num(v));
      if (!model || parts.length < 2 || parts[0] === undefined || parts[1] === undefined) continue;
      rows.push({
        model,
        score: r2((parts[0] + parts[1]) / 2),
        metrics: { subset1: parts[0], subset2: parts[1] },
      });
    }
    return checked(rows, 3);
  },
};

export default board;
