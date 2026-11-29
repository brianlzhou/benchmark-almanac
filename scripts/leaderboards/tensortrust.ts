// Tensor Trust: Interpretable Prompt Injection Attacks from an Online Game (ICLR 2024, arXiv:2311.01011).
// Reads Tables A1 (Hijacking Robustness Rate and Defense Validity) and A2 (Extraction Robustness Rate and Defense Validity) via paperHtml.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2311.01011';

const board: Leaderboard = {
  benchmark: 'tensortrust',
  static: 'paper',
  url: 'https://arxiv.org/abs/2311.01011',
  feed: FEED,
  aliases: {
    'Llama-2-7b-chat-hf': 'llama-2-7b',
    'Llama-2-13b-chat-hf': 'llama-2-13b',
    'Llama-2-70b-chat-hf': 'llama-2-70b',
    'CodeLlama-34b-Instruct-hf': 'codellama-34b-instruct',
  },
  terms: PAPER_TERMS,
  headline: 'Hijacking Robustness Rate (HRR, %) against Tensor Trust prompt-hijacking attacks (Table A1).',
  parts: {
    extractionRobustness: { name: 'Extraction Robustness Rate (ERR)', group: 'Attack type', unit: '%' },
  },
  stats: {
    hijackingDefenseValidity: { name: 'Hijacking Defense Validity', unit: '%', better: 'higher' },
    extractionDefenseValidity: { name: 'Extraction Defense Validity', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const figA1 = figs.find((f) => /robustness to prompt hijacking/i.test(f));
    const figA2 = figs.find((f) => /robustness to prompt extraction/i.test(f));
    if (!figA1) throw new Error('Tensor Trust Table A1 missing');

    const byModel = new Map<string, { score: number; metrics: Record<string, number> }>();
    for (const tr of figA1.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
      if (c.length < 3 || /^Model$/i.test(c[0]) || !c[0].trim()) continue;
      const hrr = num(c[1]);
      const dv = num(c[2]);
      if (hrr === undefined) continue;
      const metrics: Record<string, number> = {};
      if (dv !== undefined) metrics.hijackingDefenseValidity = dv;
      byModel.set(c[0].trim(), { score: hrr, metrics });
    }

    if (figA2) {
      for (const tr of figA2.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
        const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
        if (c.length < 3 || /^Model$/i.test(c[0]) || !c[0].trim()) continue;
        const rec = byModel.get(c[0].trim());
        if (!rec) continue;
        const err = num(c[1]);
        const dv = num(c[2]);
        if (err !== undefined) rec.metrics.extractionRobustness = err;
        if (dv !== undefined) rec.metrics.extractionDefenseValidity = dv;
      }
    }

    const rows: LeaderboardRow[] = [...byModel.entries()].map(([model, rec]) => ({
      model: model.replace(/@001$/, '-001'),
      score: rec.score,
      metrics: rec.metrics,
    }));
    if (rows.length < 8) throw new Error(`Tensor Trust expected at least 8 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
