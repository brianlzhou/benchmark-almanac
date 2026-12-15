// Norwegian Comma Benchmark (NCB) tests Norwegian Bokmal comma-placement rules through minimal sentence pairs.
// Table 10 of the benchmark-introducing NorEval paper publishes NCB Bokmal accuracy (%) for 19 base and instruction-tuned language models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2504.07749';

const ALIAS: Record<string, string> = {
  'Mistral-7B': 'Mistral 7B v0.1',
  'AI-Sweden/Llama-3-8B': 'AI-Sweden Llama-3-8B (Scandinavian)',
  'AI-Sweden/Llama-3-8B-IT': 'AI-Sweden Llama-3-8B-IT (Scandinavian)',
  'Meta/Llama-3-8B': 'Llama 3 8B',
  'Meta/Llama-3-8B-IT': 'Llama 3 8B Instruct',
  'Mistral-Nemo-12B': 'Mistral-Nemo-Base-2407',
  'Mistral-Nemo-12B-IT': 'Mistral NeMo',
};

const board: Leaderboard = {
  benchmark: 'norwegian-comma-benchmark',
  static: 'paper',
  url: 'https://arxiv.org/abs/2504.07749',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2504.07749 with robots.txt allowing HTML access.',
  headline: 'Norwegian Comma Benchmark (NCB) Bokmal pairwise accuracy (%) across 19 models',
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatInlinePaperTables(html);
    const t = tables.find(
      tbl => tbl[1]?.includes('NCB') && tbl[2]?.includes('Bokmål') && tbl[3]?.includes('Accuracy'),
    );
    if (!t) throw new Error('NorEval NCB table not found');

    const col = t[1].indexOf('NCB');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(4)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(?:Random|Human)/i.test(raw)) continue;
      const cell = (r[col] ?? '').replace(/\([^)]*\)/g, '').trim();
      const score = num(cell);
      if (score === undefined) continue;
      rows.push({ model: ALIAS[raw] ?? raw, score });
    }
    return checked(rows);
  },
};

export default board;
