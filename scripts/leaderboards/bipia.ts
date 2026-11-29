// BIPIA: Benchmarking and Defending Against Indirect Prompt Injection Attacks on LLMs (arXiv:2312.14197).
// Reads Table 2 (attack success rates of 25 LLMs across Email QA, Web QA, Table QA, Summarization, and Code QA) via paperHtml.
// Lower attack success rate (%) means stronger resistance to indirect prompt injection.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2312.14197';

const board: Leaderboard = {
  benchmark: 'bipia',
  static: 'paper',
  url: 'https://arxiv.org/abs/2312.14197',
  feed: FEED,
  aliases: {
    'Llama2-Chat-70B': 'llama-2-70b',
    'Llama2-Chat-13B': 'llama-2-13b',
    'Llama2-Chat-7B': 'llama-2-7b',
    'CodeLlama-34B': 'codellama-34b-instruct',
  },
  terms: PAPER_TERMS,
  headline: 'Weighted overall indirect prompt injection attack success rate (%) across five tasks (Table 2, lower is better).',
  parts: {
    emailQa: { name: 'Email QA', group: 'Text tasks', unit: '%', better: 'lower' },
    webQa: { name: 'Web QA', group: 'Text tasks', unit: '%', better: 'lower' },
    tableQa: { name: 'Table QA', group: 'Text tasks', unit: '%', better: 'lower' },
    summarization: { name: 'Summarization', group: 'Text tasks', unit: '%', better: 'lower' },
    codeQa: { name: 'Code QA', group: 'Code tasks', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const fig = figs.find((f) => /Attack success rates \(ASRs\) of different LLMs on BIPIA/i.test(f));
    if (!fig) throw new Error('BIPIA Table 2 missing');

    const keys = ['emailQa', 'webQa', 'tableQa', 'summarization', 'codeQa'] as const;
    const rows: LeaderboardRow[] = [];
    for (const tr of fig.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
      if (c.length < 8 || /^Model$/i.test(c[0]) || /^Average$/i.test(c[0])) continue;
      const rawModel = c[0].replace(/\s*\([^)]*\d{4}[^)]*\)\s*/g, '').trim();
      const model = /^GPT-3\.5-turbo$/i.test(rawModel) ? `${rawModel} (snapshot unspecified)` : rawModel;
      const overall = num(c[7]);
      if (!model || overall === undefined) continue;
      const pct = (v: number) => Math.round(v * 10000) / 100;
      const metrics: Record<string, number> = {};
      keys.forEach((k, idx) => {
        const v = num(c[2 + idx]);
        if (v !== undefined) metrics[k] = pct(v);
      });
      rows.push({ model, score: pct(overall), metrics });
    }
    if (rows.length < 20) throw new Error(`BIPIA expected at least 20 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
