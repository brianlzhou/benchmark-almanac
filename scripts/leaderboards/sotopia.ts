// SOTOPIA: Interactive Evaluation for Social Intelligence in Language Agents (ICLR 2024 Spotlight, arXiv:2310.11667).
// Reads Table 2 (aggregated model scores across seven social intelligence dimensions) via throttled paperHtml.
// Headline is Goal completion (0 to 10); Believability, Relationship, Knowledge, Secret keeping, Social rules, and Financial benefit are kept as parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2310.11667';

const board: Leaderboard = {
  benchmark: 'sotopia',
  static: 'paper',
  url: 'https://arxiv.org/abs/2310.11667',
  feed: FEED,
  aliases: {
    'Llama-2-70b-chat': 'llama-2-70b',
  },
  terms: PAPER_TERMS,
  headline: 'Goal completion score (0 to 10) averaged across partner models on SOTOPIA (Table 2).',
  parts: {
    believability: { name: 'Believability (0 to 10)', group: 'Social dimension', unit: 'score' },
    relationship: { name: 'Relationship (-5 to 5)', group: 'Social dimension', unit: 'score' },
    knowledge: { name: 'Knowledge (0 to 10)', group: 'Social dimension', unit: 'score' },
    secret: { name: 'Secret keeping (-10 to 0)', group: 'Social dimension', unit: 'score' },
    socialRules: { name: 'Social rules (-10 to 0)', group: 'Social dimension', unit: 'score' },
    financial: { name: 'Financial benefit (-5 to 5)', group: 'Social dimension', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const fig = figs.find((f) => /aggregated performance of each model by averaging across different partner/i.test(f));
    if (!fig) throw new Error('SOTOPIA Table 2 missing');

    const trs = [...fig.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((tr) =>
      [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => text(c[1])),
    );
    const hdr = trs.find((r) => r.includes('GPT-4') && r.includes('GPT-3.5'));
    if (!hdr) throw new Error('SOTOPIA Table 2 header missing');
    const models = hdr.slice(2).map((m) => m.trim());
    const data: Record<string, { goal?: number; metrics: Record<string, number> }> = Object.fromEntries(
      models.map((m) => [m, { metrics: {} }]),
    );

    const dimMap: Record<string, string> = {
      Bel: 'believability',
      Rel: 'relationship',
      Kno: 'knowledge',
      Sec: 'secret',
      Soc: 'socialRules',
      Fin: 'financial',
    };

    for (const r of trs) {
      if (r.length < 2 + models.length) continue;
      const dim = r[0].trim();
      if (dim === 'Goal') {
        models.forEach((m, i) => {
          const v = num(r[2 + i]);
          if (v !== undefined) data[m].goal = v;
        });
      } else if (dim in dimMap) {
        models.forEach((m, i) => {
          const v = num(r[2 + i]);
          if (v !== undefined) data[m].metrics[dimMap[dim]] = v;
        });
      }
    }

    const rows: LeaderboardRow[] = models
      .filter((m) => data[m].goal !== undefined)
      .map((m) => ({
        model: m === 'Llama-2' ? 'Llama-2-70b-chat' : m === 'MPT' ? 'MPT-30B-Chat' : m,
        score: data[m].goal!,
        metrics: data[m].metrics,
      }));
    if (rows.length < 4) throw new Error(`SOTOPIA expected 4 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
