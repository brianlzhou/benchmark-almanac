import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2412.08905';

function cleanModel(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (/^GPT\s*4o$/i.test(s)) return 'GPT-4o (snapshot unspecified)';
  if (/^GPT\s*4o-mini$/i.test(s)) return 'GPT-4o-mini (snapshot unspecified)';
  return s;
}

export default {
  benchmark: 'phibench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 1 of arXiv:2412.08905 (Abdin et al., Microsoft, 2024).',
  headline: 'Overall accuracy (%) on Microsoft internal PhiBench from Table 1 of arXiv:2412.08905.',
  aliases: {
    'phi-4 14b': 'phi-4',
    'phi-3 14b': 'phi-3-medium-14b',
    'Qwen 2.5 14b instruct': 'qwen2-5-14b',
    'Llama-3.3 70b instruct': 'llama-3-3-70b-instruct',
    'Qwen 2.5 72b instruct': 'qwen2-5-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 12 && g.some((r) => /PhiBench\s*\(internal\)/i.test(r[1] ?? '')),
    );
    if (!t) throw new Error('phibench: Table 1 not found');
    const hdr = t[1];
    const row = t.find((r) => /PhiBench\s*\(internal\)/i.test(r[1] ?? ''));
    if (!hdr || !row) throw new Error('phibench: PhiBench row not found');
    const rows: LeaderboardRow[] = [];
    for (let c = 2; c < hdr.length; c++) {
      const name = cleanModel(hdr[c] ?? '');
      const score = num(row[c]);
      if (!name || score === undefined) continue;
      rows.push({ model: name, score });
    }
    if (rows.length !== 7) throw new Error(`phibench: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
