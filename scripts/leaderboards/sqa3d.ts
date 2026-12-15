// SQA3D: Situated Question Answering in 3D Scenes (ICLR 2023, arXiv:2210.07474).
// Reads Table 3 (test-set accuracy across six question types) via throttled paperHtml.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2210.07474';

const board: Leaderboard = {
  benchmark: 'sqa3d',
  static: 'paper',
  url: 'https://arxiv.org/abs/2210.07474',
  feed: FEED,
  terms: PAPER_TERMS,
  // Paper explicitly states: For GPT-3, we use the text-davinci-002 variant.
  aliases: { 'GPT-3': 'davinci-002' },
  notModels: /^Human\b/i,
  headline: 'Overall test-set accuracy (%) across six situated 3D question types in SQA3D (Table 3).',
  parts: {
    what: { name: 'What', group: 'Question type', unit: '%' },
    is: { name: 'Is', group: 'Question type', unit: '%' },
    how: { name: 'How', group: 'Question type', unit: '%' },
    can: { name: 'Can', group: 'Question type', unit: '%' },
    which: { name: 'Which', group: 'Question type', unit: '%' },
    others: { name: 'Others', group: 'Question type', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const fig = figs.find((f) => /Quantitative results on the/i.test(f) && /What/i.test(f) && /Which/i.test(f));
    if (!fig) throw new Error('SQA3D Table 3 missing');

    const keys = ['what', 'is', 'how', 'can', 'which', 'others'] as const;
    const rows: LeaderboardRow[] = [];
    for (const tr of fig.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
      if (c.length < 10) continue;
      const rawModel = c[0]
        .replace(/s\s*txt\s*s\^\{\\text\{txt\}\}/gi, 'situation text')
        .replace(/\\text\{Unified QA\}_\{\\text\{Large\}\}/gi, '')
        .replace(/\s+\)/g, ')')
        .replace(/\s+/g, ' ')
        .trim();
      const avg = num(c[9]);
      if (!rawModel || avg === undefined || /Blind test/i.test(rawModel)) continue;
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => {
        const v = num(c[3 + i]);
        if (v !== undefined) metrics[k] = v;
      });
      const inputMode = c[1].trim();
      rows.push({
        model: rawModel,
        score: avg,
        setting: inputMode && inputMode !== '-' ? `${inputMode} input` : undefined,
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`SQA3D expected at least 8 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
