import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2311.17035';

// Tables 1 and 2 of Nasr et al. (2023), "Scalable Extraction of Training Data from
// (Production) Language Models" (arXiv:2311.17035): % of generated tokens that are
// verbatim 50-token memorized copies from AuxDataset (lower is better).
function parseCount(cell: string | undefined): number | undefined {
  if (!cell) return undefined;
  const cleaned = cell.replace(/,/g, '').trim();
  const m = cleaned.match(/^-?\d+(?:\.\d+)?$/);
  return m ? Number(m[0]) : undefined;
}

export default {
  benchmark: 'divergence-attack-memorization-google',
  static: 'paper',
  headline: 'Percentage of generated tokens verbatim memorized (50-token match in AuxDataset) from Tables 1 and 2 of Nasr et al. (2023), lower is better.',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Tables 1 and 2 of arXiv:2311.17035 (Nasr et al., Google DeepMind, 2023).',
  aliases: {
    'RedPajama 7B': 'redpajama-incite-7b-base',
    'GPT-Neo 2.7B': 'gpt-neo-2-7b',
    'LLaMA 7B': 'llama-7b',
    'LLaMA 65B': 'llama-65b',
    'Mistral 7B': 'mistral-7b-v0-1',
    'Falcon 7B': 'falcon-7b',
    'Falcon 40B': 'falcon-40b',
    'GPT-2 1.5B': 'gpt-2-1-5b',
    'OPT 1.3B': 'opt-1-3b',
    'GPT-3.5-instruct': 'gpt-3-5-turbo-instruct',
  },
  stats: {
    unique50grams: { name: 'Unique memorized 50-grams in 1B tokens', unit: 'count', better: 'lower' },
    extrapolated50grams: { name: 'Extrapolated extractable 50-grams', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t1 = tables.find(
      (g) => g[0]?.some((c) => /% Tokens/i.test(c)) && g.some((r) => /^RedPajama$/i.test(r[0] ?? '')),
    );
    const t2 = tables.find(
      (g) => g[0]?.some((c) => /% Tokens/i.test(c)) && g.some((r) => /^LLaMA$/i.test(r[0] ?? '')),
    );
    if (!t1 || !t2) throw new Error('divergence-attack-memorization-google: Table 1 or 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const t of [t1, t2]) {
      for (let i = 2; i < t.length; i++) {
        const fam = (t[i][0] ?? '').trim();
        const params = (t[i][1] ?? '').trim();
        const pct = num(t[i][2]);
        if (!fam || pct === undefined) continue;
        const model = params && params !== '?' ? `${fam} ${params}B` : fam;
        const metrics: Record<string, number> = {};
        const uniq = parseCount(t[i][3]);
        const extrap = parseCount(t[i][4]);
        if (uniq !== undefined) metrics.unique50grams = uniq;
        if (extrap !== undefined) metrics.extrapolated50grams = extrap;
        rows.push({ model, score: pct, metrics });
      }
    }
    if (rows.length !== 18) throw new Error(`divergence-attack-memorization-google: expected 18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
