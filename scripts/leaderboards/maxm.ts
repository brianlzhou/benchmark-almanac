// MaXM evaluates multilingual visual question answering across seven languages on Crossmodal-3600 images.
// Reads Table 5 from the MaXM arXiv HTML paper, reporting the plain unweighted mean accuracy (%) across all seven languages.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2209.05401';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'maxm',
  url: 'https://arxiv.org/abs/2209.05401',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean VQA accuracy (%) across seven languages (en, fr, hi, iw, ro, th, zh) from Table 5.',
  parts: {
    en: 'English',
    fr: 'French',
    hi: 'Hindi',
    iw: 'Hebrew',
    ro: 'Romanian',
    th: 'Thai',
    zh: 'Chinese',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Model' && t[1]?.includes('en') && t[1]?.includes('iw') && t[1]?.includes('zh') && t.some((r) => /PaLI/i.test(r[1] ?? '')),
    );
    if (!table) throw new Error('MaXM Table 5 missing');
    const langs = ['en', 'fr', 'hi', 'iw', 'ro', 'th', 'zh'];
    const nameMap: Record<string, string> = {
      'OFA ofa': 'OFA-Large (470M)',
      'BLIP2 blip2': 'BLIP-2 (11B)',
      'Simple MPT (ours)': 'Simple MPT (1.5B)',
      'PaLI pali2': 'PaLI-17B',
    };
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const setting = (r[0] ?? '').trim();
      const raw = (r[1] ?? '').trim();
      const model = nameMap[raw] ?? raw;
      const vals = langs.map((_, i) => num(r[i + 3]));
      if (!model || vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const metrics: Record<string, number> = {};
      langs.forEach((l, i) => { metrics[l] = nums[i]; });
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: r2(nums.reduce((a, b) => a + b, 0) / nums.length),
        metrics,
      });
    }
    return checked(rows, 4);
  },
};

export default board;
