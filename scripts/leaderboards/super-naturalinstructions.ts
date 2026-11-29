// Super-NaturalInstructions: Generalization via Declarative Instructions on 1600+ NLP Tasks (EMNLP 2022).
// Reads Table 3 from arXiv:2204.07705 HTML via throttled paperHtml.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2204.07705';

const board: Leaderboard = {
  benchmark: 'super-naturalinstructions',
  static: 'paper',
  url: 'https://arxiv.org/abs/2204.07705',
  feed: FEED,
  aliases: {
    'GPT3 (175B)': 'gpt-3-175b-davinci',
  },
  terms: PAPER_TERMS,
  headline: 'Aggregated ROUGE-L on unseen English test tasks in Super-NaturalInstructions (Table 3).',
  parts: {
    crossLingual: { name: 'Cross-lingual unseen tasks', group: 'Track', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const fig = figs.find((f) => /overall performance of different methods on unseen tasks/i.test(f));
    if (!fig) throw new Error('Super-NaturalInstructions Table 3 missing');

    const rows: LeaderboardRow[] = [];
    for (const tr of fig.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => text(c[1]));
      if (cells.length < 3) continue;
      // Rows have either [Group, Model, En, X-lingual] (4 cells) or [Model, En, X-lingual] (3 cells)
      const off = cells.length >= 4 ? 1 : 0;
      const rawModel = cells[off]
        .replace(/m\s*T\s*k\s*k\s*-Instruct/i, 'mTk-Instruct')
        .replace(/T\s*k\s*k\s*-Instruct/i, 'Tk-Instruct')
        .replace(/\(ours,\s*(\d+B)\)/i, '($1)')
        .replace(/\s+/g, ' ')
        .trim();
      const en = num(cells[off + 1]);
      if (!rawModel || en === undefined || /^Methods/i.test(rawModel)) continue;
      if (/Copying|Supervised Training/i.test(rawModel)) continue;
      const xling = num(cells[off + 2]);
      const metrics: Record<string, number> = {};
      if (xling !== undefined) metrics.crossLingual = xling;
      const pm = rawModel.match(/\((\d+)B\)/i);
      rows.push({
        model: rawModel,
        score: en,
        params: pm ? Number(pm[1]) : undefined,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    if (rows.length < 6) throw new Error(`Super-NaturalInstructions expected at least 6 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
