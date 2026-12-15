import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2210.03350';

const SETTING_MAP: Record<string, string> = {
  'direct prompting': 'direct',
  'chain of thought': 'chain-of-thought',
  'self-ask': 'self-ask',
  'self-ask + search': 'self-ask + search',
};

function cleanCell(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

const board: Leaderboard = {
  benchmark: 'bamboogle',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Table 1 from Measuring and Narrowing the Compositionality Gap in Language Models (arXiv:2210.03350, arXiv license).',
  headline: 'Manually judged accuracy (%) on the 125 two-hop Bamboogle questions across Davinci-002 prompting settings (Table 1).',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(`https://arxiv.org/html/${ARXIV}`);
    const figs = [...html.matchAll(/<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi)];
    const fig = figs.find((f) => /Table\s+1\b/i.test(f[1]) && /Bamboogle/i.test(f[1]));
    if (!fig) throw new Error('bamboogle: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    const trs = [...fig[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
    for (const tr of trs) {
      const cells = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => cleanCell(c[1]));
      const label = (cells[0] ?? '').toLowerCase();
      const setting = SETTING_MAP[label];
      if (!setting) continue;
      const score = num(cells[1] ?? '');
      if (score === undefined) continue;
      rows.push({
        model: 'davinci-002',
        setting,
        score,
      });
    }
    if (rows.length !== 4) {
      throw new Error(`bamboogle: expected 4 Davinci-002 rows, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
