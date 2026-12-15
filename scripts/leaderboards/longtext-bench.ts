// LongText-Bench (X-Omni): long text rendering accuracy (0–1) across English and Chinese prompts.
// Parses the official Leaderboard markdown table in the Hugging Face dataset card (X-Omni/LongText-Bench).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { guardSnapshot } from '../lib/boards/lb-ps-pub-snapshot.ts';

const PAGE = 'https://huggingface.co/datasets/X-Omni/LongText-Bench';
const FEED = 'https://huggingface.co/datasets/X-Omni/LongText-Bench/raw/main/README.md';

const board: Leaderboard = {
  benchmark: 'longtext-bench',
  static: 'paper',
  url: PAGE,
  feed: FEED,
  terms: 'Published by the X-Omni team on Hugging Face (Apache-2.0); source attribution applies.',
  parts: {
    english: { name: 'English', group: 'Language' },
    chinese: { name: 'Chinese', group: 'Language' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const lines = md.split('\n');
    const hdrIdx = lines.findIndex((l) => /^\|\s*Method\s*\|.*Avg\./i.test(l));
    if (hdrIdx < 0) throw new Error('LongText-Bench Leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (let i = hdrIdx + 2; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line.startsWith('|')) break;
      const cells = line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      const rawModel = cells[0];
      const openFlag = cells[1];
      const avg = num(cells[2]);
      const en = num(cells[3]);
      const zh = num(cells[4]);
      if (!rawModel || avg === undefined) continue;
      const metrics: Record<string, number> = {};
      if (en !== undefined) metrics.english = en;
      if (zh !== undefined) metrics.chinese = zh;
      rows.push({
        model: guardSnapshot(rawModel),
        score: avg,
        open: /✓|✔|yes/i.test(openFlag) ? true : false,
        date: '2025-07-29',
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checked(rows, 10);
  },
};

export default board;
