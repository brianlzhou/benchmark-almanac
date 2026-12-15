// jp-text-render-bench measures how accurately image generation models draw Japanese text.
// Reads the full-set overall table (equal-weight mean of 13 categories C02-C13 and C15), plus tier and category splits.
// The two baseline models ran only a 22-prompt subset and are excluded from headline rows.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/nyosegawa/jp-text-render-bench/main/README.md';

const CATS: Record<string, string> = {
  C01: 'Short signs',
  C02: 'Hiragana only',
  C03: 'Katakana only',
  C04: 'Common-use kanji',
  C05: 'Kanji with many strokes',
  C06: 'Long text',
  C07: 'Small and dense text',
  C08: 'Vertical writing',
  C09: 'Dakuten, handakuten and small kana',
  C10: 'Japan vs China glyphs',
  C11: 'Meaningless strings',
  C12: 'Long body text (hard)',
  C13: 'Tiny text (hard)',
  C14: 'Rare kanji sequences (hard)',
  C15: 'Long vertical text (hard)',
};

const board: Leaderboard = {
  benchmark: 'jp-text-render-bench',
  url: 'https://github.com/nyosegawa/jp-text-render-bench',
  feed: FEED,
  terms: 'The jp-text-render-bench repository uses the MIT License at https://github.com/nyosegawa/jp-text-render-bench/blob/main/LICENSE.',
  aliases: {
    'Nano Banana 2.1': 'gemini-nano-banana-2-1',
  },
  parts: {
    standard: { name: 'Standard prompts', group: 'Tier', unit: 'score' },
    hard: { name: 'Hard prompts', group: 'Tier', unit: 'score' },
    ...Object.fromEntries(Object.entries(CATS).map(([k, name]) => [k, { name: `${k}: ${name}`, group: 'Category', unit: 'score' }])),
  },
  stats: {
    usableImages: { name: 'Usable images', unit: '%', better: 'higher', note: 'Share of images where at least two of three readers transcribed every target line exactly with no extra line.' },
    extraRate: { name: 'Extra character rate', unit: 'score', better: 'lower', note: 'Transcribed characters absent from the target text, per target character.' },
  },
  async fetch() {
    const md = await fetchText(FEED);
    const tables = markdownTables(md);
    const main = tables.find((t) => t[0]?.join('|') === 'Model|text_score|95% CI|Rank range|Usable images|extra_rate');
    const tiers = tables.find((t) => t[0]?.join('|') === 'Model|Standard|95% CI|Hard|95% CI');
    const cats = tables.find((t) => t[0]?.[0] === 'Model' && t[0]?.[1] === 'C01' && t[0]?.[15] === 'C15');
    if (!main || !tiers || !cats) throw new Error('jp-text-render-bench result tables missing');

    const tierMap = new Map(tiers.slice(1).map((r) => [r[0], r]));
    const catMap = new Map(cats.slice(1).map((r) => [r[0], r]));
    const rows: LeaderboardRow[] = [];

    for (const [model, scoreStr, ciStr, rankStr, usableStr, extraStr] of main.slice(1)) {
      const score = num(scoreStr);
      if (!model || score === undefined) continue;
      const ci = ciStr.match(/(\d+\.\d+)\s*-\s*(\d+\.\d+)/);
      const rk = rankStr.match(/(\d+)(?:\s*-\s*(\d+))?/);
      const metrics: Record<string, number> = {};
      const usable = num(usableStr);
      const extra = num(extraStr);
      if (usable !== undefined) metrics.usableImages = Number((usable * 100).toFixed(4));
      if (extra !== undefined) metrics.extraRate = extra;
      if (rk) {
        metrics.rankLow = Number(rk[1]);
        metrics.rankHigh = Number(rk[2] ?? rk[1]);
      }
      const tr = tierMap.get(model);
      if (tr) {
        const s = num(tr[1]);
        const h = num(tr[3]);
        if (s !== undefined) metrics.standard = s;
        if (h !== undefined) metrics.hard = h;
      }
      const cr = catMap.get(model);
      if (cr) {
        Object.keys(CATS).forEach((k, idx) => {
          const v = num(cr[idx + 1]);
          if (v !== undefined) metrics[k] = v;
        });
      }
      rows.push({
        model,
        score,
        ...(ci ? { low: Number(ci[1]), high: Number(ci[2]) } : {}),
        metrics,
      });
    }
    return checked(rows, 5);
  },
};

export default board;
