// LooGLE: Can Long-Context Language Models Understand Long Contexts? (ACL 2024).
// Reads Tables 0 and 1 from the official LooGLE project site (bigai-nlco.github.io/LooGLE/).
// Headline is Long-dependency QA GPT-4 judge score (%); Short-dependency QA, arXiv summarization,
// and Cloze scores are attached as parts alongside ROUGE-L, METEOR, and BERTScore stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://bigai-nlco.github.io/LooGLE/';

const board: Leaderboard = {
  benchmark: 'loogle',
  url: FEED,
  feed: FEED,
  terms: 'The LooGLE authors publish the public leaderboard at https://bigai-nlco.github.io/LooGLE/.',
  headline: 'Long-dependency QA GPT-4 judge accuracy (%) on post-2022 long documents.',
  parts: {
    shortDepQaGpt4: { name: 'Short-dependency QA', group: 'GPT-4 judge', unit: '%' },
    arxivSumGpt4: { name: 'arXiv summarization', group: 'GPT-4 judge', unit: '%' },
    clozeExactMatch: { name: 'Cloze exact match', group: 'Cloze', unit: '%' },
    clozePartialMatch: { name: 'Cloze partial match', group: 'Cloze', unit: '%' },
  },
  stats: {
    rougeL: { name: 'Long-dep ROUGE-L', unit: 'score', better: 'higher' },
    meteor: { name: 'Long-dep METEOR', unit: 'score', better: 'higher' },
    bertScore: { name: 'Long-dep BERTScore', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const tbls = [...html.matchAll(/<table[\s\S]*?<\/table>/gi)].map((m) => m[0]);
    if (tbls.length < 2) throw new Error('LooGLE tables missing');

    const byModel = new Map<string, { setting?: string; score?: number; metrics: Record<string, number> }>();
    const ensure = (model: string, ctx: string) => {
      let rec = byModel.get(model);
      if (!rec) {
        rec = { setting: ctx && ctx !== '-' ? `${ctx} context` : undefined, metrics: {} };
        byModel.set(model, rec);
      }
      return rec;
    };

    // Table 0: Short dependency QA + Cloze
    for (const tr of tbls[0].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
      if (c.length < 12 || /^Models$/i.test(c[0]) || /^Bleu1$/i.test(c[0])) continue;
      const rec = ensure(c[0].trim(), c[1].trim());
      const sdGpt4 = num(c[9]);
      const clozeEm = num(c[10]);
      const clozePm = num(c[11]);
      if (sdGpt4 !== undefined) rec.metrics.shortDepQaGpt4 = sdGpt4;
      if (clozeEm !== undefined) rec.metrics.clozeExactMatch = clozeEm;
      if (clozePm !== undefined) rec.metrics.clozePartialMatch = clozePm;
    }

    // Table 1: arXiv paper summarization + Long dependency QA
    let section: 'sum' | 'long' | '' = '';
    for (const tr of tbls[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
      if (c.length === 1) {
        if (/summarization/i.test(c[0])) section = 'sum';
        else if (/Long dependency QA/i.test(c[0])) section = 'long';
        continue;
      }
      if (c.length < 10 || /^Models$/i.test(c[0])) continue;
      const rec = ensure(c[0].trim(), c[1].trim());
      const gpt4 = num(c[9]);
      if (section === 'sum' && gpt4 !== undefined) {
        rec.metrics.arxivSumGpt4 = gpt4;
      } else if (section === 'long' && gpt4 !== undefined) {
        rec.score = gpt4;
        const rl = num(c[6]);
        const met = num(c[7]);
        const bs = num(c[8]);
        if (rl !== undefined) rec.metrics.rougeL = rl;
        if (met !== undefined) rec.metrics.meteor = met;
        if (bs !== undefined) rec.metrics.bertScore = bs;
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (rec.score === undefined) continue;
      rows.push({ model, score: rec.score, setting: rec.setting, metrics: rec.metrics });
    }
    if (rows.length < 6) throw new Error(`LooGLE expected at least 6 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
