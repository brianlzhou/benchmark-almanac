// The source reports no overall score. The headline is the plain mean of Chinese CER (%) and English WER (%) on the CV3-Eval Multilingual Voice Cloning subset, computed by this importer.
// Reads Table 5 from the CosyVoice 3 arXiv HTML paper, keeping additional language error rates in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.17589';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'cv3-eval',
  url: 'https://arxiv.org/abs/2505.17589',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Table 5 reports per-language CER/WER without an aggregate column, so this is the plain mean of Chinese CER and English WER (the two languages scored for every model).',
  parts: {
    zh: { name: 'Chinese CER', unit: '%', better: 'lower' },
    en: { name: 'English WER', unit: '%', better: 'lower' },
    ja: { name: 'Japanese CER', unit: '%', better: 'lower' },
    ko: { name: 'Korean CER', unit: '%', better: 'lower' },
    de: { name: 'German WER', unit: '%', better: 'lower' },
    es: { name: 'Spanish WER', unit: '%', better: 'lower' },
    fr: { name: 'French WER', unit: '%', better: 'lower' },
    it: { name: 'Italian WER', unit: '%', better: 'lower' },
    ru: { name: 'Russian WER', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.join('|') === 'Model|zh|en|ja|ko|de|es|fr|it|ru');
    if (!table) throw new Error('CV3-Eval Table 5 missing');
    const langs = ['zh', 'en', 'ja', 'ko', 'de', 'es', 'fr', 'it', 'ru'];
    const rows: LeaderboardRow[] = [];
    let lastBase = '';
    for (const r of table.slice(1)) {
      const raw = r[0]?.trim();
      if (!raw) continue;
      let model = raw;
      let setting: string | undefined;
      if (raw.startsWith('+')) {
        model = lastBase;
        setting = raw.replace(/^\+\s*/, '').trim();
      } else {
        lastBase = raw;
      }
      const zh = num(r[1]);
      const en = num(r[2]);
      if (!model || zh === undefined || en === undefined) continue;
      const metrics: Record<string, number> = {};
      langs.forEach((l, i) => {
        const v = num(r[i + 1]);
        if (v !== undefined) metrics[l] = v;
      });
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: r2((zh + en) / 2),
        metrics,
      });
    }
    return checked(rows, 9);
  },
};

export default board;
