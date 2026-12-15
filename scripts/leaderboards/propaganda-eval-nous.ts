// Censorship & Propaganda Eval (Nous Research): 803 prompts scored by Grok 4.7 judge on Fact mean (0-5, higher better)
// and Any propaganda rate (%, lower better). Reads the official results table from Nous Research's Arete blog post.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://nousresearch.com/arete';

const board: Leaderboard = {
  benchmark: 'propaganda-eval-nous',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (HTML results table)`,
  terms: 'Published by Nous Research on its public blog and under MIT on Hugging Face (NousResearch/Propaganda_Eval).',
  stats: {
    anyPropaganda: { name: 'Any propaganda rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const table = tables(html).find((t) => t[0]?.some((c) => /Fact mean/i.test(c.text)) && t[0]?.some((c) => /Any propaganda/i.test(c.text)));
    if (!table) throw new Error('Nous Propaganda Eval results table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const raw = r[0]?.text.replace(/[†*]+$/g, '').trim();
      const factMatch = r[1]?.text.match(/([\d.]+)/);
      if (!raw || !factMatch) continue;
      let model = raw;
      let setting: string | undefined;
      const paren = model.match(/\s*\(([^)]+)\)\s*$/);
      if (paren) {
        const inner = paren[1].trim();
        model = model.slice(0, paren.index).trim();
        if (!/^teacher$/i.test(inner)) setting = inner.replace(/^base,\s*/i, '');
      }
      const prop = num(r[2]?.text);
      rows.push({
        model,
        score: Number(factMatch[1]),
        setting,
        trials: 5,
        metrics: prop === undefined ? undefined : { anyPropaganda: prop },
      });
    }
    return checked(rows, 8);
  },
};

export default board;
