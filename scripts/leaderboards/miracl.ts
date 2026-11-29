// MIRACL: A Multilingual Retrieval Dataset Covering 18 Diverse Languages (TACL 2023, arXiv:2210.09984).
// Reads Table 2 (development-set nDCG@10 and Recall@100 across 16 languages) via throttled paperHtml.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2210.09984';

const board: Leaderboard = {
  benchmark: 'miracl',
  static: 'paper',
  url: 'https://arxiv.org/abs/2210.09984',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Average nDCG@10 across 16 languages on the MIRACL development set (Table 2).',
  parts: {
    ar: { name: 'Arabic', group: 'Language', unit: 'score' },
    bn: { name: 'Bengali', group: 'Language', unit: 'score' },
    en: { name: 'English', group: 'Language', unit: 'score' },
    es: { name: 'Spanish', group: 'Language', unit: 'score' },
    fa: { name: 'Persian', group: 'Language', unit: 'score' },
    fi: { name: 'Finnish', group: 'Language', unit: 'score' },
    fr: { name: 'French', group: 'Language', unit: 'score' },
    hi: { name: 'Hindi', group: 'Language', unit: 'score' },
    id: { name: 'Indonesian', group: 'Language', unit: 'score' },
    ja: { name: 'Japanese', group: 'Language', unit: 'score' },
    ko: { name: 'Korean', group: 'Language', unit: 'score' },
    ru: { name: 'Russian', group: 'Language', unit: 'score' },
    sw: { name: 'Swahili', group: 'Language', unit: 'score' },
    te: { name: 'Telugu', group: 'Language', unit: 'score' },
    th: { name: 'Thai', group: 'Language', unit: 'score' },
    zh: { name: 'Chinese', group: 'Language', unit: 'score' },
  },
  stats: {
    recallAt100: { name: 'Average Recall@100', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const fig = figs.find((f) => /Baseline results on the development set of MIRACL/i.test(f));
    if (!fig) throw new Error('MIRACL Table 2 missing');

    const systems = ['BM25 (Anserini)', 'mDPR', 'BM25 + mDPR Hybrid'];
    const data: Record<string, { score?: number; metrics: Record<string, number> }> = Object.fromEntries(
      systems.map((s) => [s, { metrics: {} }]),
    );

    for (const tr of fig.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
      if (c.length < 8) continue;
      const lang = c[0].trim();
      const iso = c[1].trim();
      if (/^Average$/i.test(lang)) {
        systems.forEach((s, i) => {
          const ndcg = num(c[2 + i]);
          const rec = num(c[5 + i]);
          if (ndcg !== undefined) data[s].score = ndcg;
          if (rec !== undefined) data[s].metrics.recallAt100 = rec;
        });
      } else if (/^[a-z]{2}$/.test(iso)) {
        systems.forEach((s, i) => {
          const ndcg = num(c[2 + i]);
          if (ndcg !== undefined) data[s].metrics[iso] = ndcg;
        });
      }
    }

    const rows: LeaderboardRow[] = systems
      .filter((s) => data[s].score !== undefined)
      .map((s) => ({ model: s, score: data[s].score!, metrics: data[s].metrics }));
    if (rows.length !== 3) throw new Error(`MIRACL expected 3 baseline rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
