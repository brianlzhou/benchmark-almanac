// The source reports no overall score. The headline is the plain mean of the 6 XNLI evaluation languages in the XLM README, computed by this importer.
// Reads the official facebookresearch/XLM README cross-lingual classification table.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/facebookresearch/XLM/main/README.md';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'xnli',
  url: 'https://github.com/facebookresearch/XLM',
  feed: FEED,
  static: 'paper',
  terms: 'Public official results published in the facebookresearch/XLM repository on GitHub (CC BY-NC 4.0).',
  headline: 'The README reports six XNLI languages separately, so this is the plain mean across English, Spanish, German, Arabic, Chinese, and Urdu.',
  parts: {
    en: 'English',
    es: 'Spanish',
    de: 'German',
    ar: 'Arabic',
    zh: 'Chinese',
    ur: 'Urdu',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = (await fetchText(FEED)).replace(/^(?!\s*\|)([^\n]*\|[^\n]*)$/gm, '|$1|');
    const t = markdownTables(raw).find((tbl) => tbl[0]?.join('|') === 'Model|lg|en|es|de|ar|zh|ur');
    if (!t) throw new Error('XNLI classification table missing in XLM README');
    const langs = ['en', 'es', 'de', 'ar', 'zh', 'ur'];
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const base = r[0]?.trim();
      const lg = r[1]?.trim();
      if (!base) continue;
      const vals = langs.map((_, i) => num(r[i + 2]));
      if (vals.some((v) => v === undefined)) continue;
      const metrics = Object.fromEntries(langs.map((k, i) => [k, vals[i]!]));
      rows.push({
        model: lg ? `${base} (${lg} languages)` : base,
        score: r2((vals as number[]).reduce((a, b) => a + b, 0) / langs.length),
        metrics,
      });
    }
    return checked(rows, 4);
  },
};

export default board;
