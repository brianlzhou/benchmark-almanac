// Lost in the Middle: How Language Models Use Long Contexts (TACL 2024, arXiv:2307.03172).
// Reads Table 6 (20-document multi-document QA across five gold-document positions) and merges
// Closed-Book and Oracle accuracy from Table 1 and input lengths from Tables 2 and 3.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { num, text } from '../lib/html.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2307.03172';

const board: Leaderboard = {
  benchmark: 'lost-in-the-middle',
  static: 'paper',
  url: 'https://arxiv.org/abs/2307.03172',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Mean accuracy (%) across all five tested gold-document positions in 20-document multi-document QA (Table 6).',
  parts: {
    index0: { name: 'Position 1 (Index 0)', group: '20-document position', unit: '%' },
    index4: { name: 'Position 5 (Index 4)', group: '20-document position', unit: '%' },
    index9: { name: 'Position 10 (Index 9, middle)', group: '20-document position', unit: '%' },
    index14: { name: 'Position 15 (Index 14)', group: '20-document position', unit: '%' },
    index19: { name: 'Position 20 (Index 19)', group: '20-document position', unit: '%' },
    closedBook: { name: 'Closed-book baseline', group: 'Reference', unit: '%' },
    oracle: { name: 'Oracle single-document', group: 'Reference', unit: '%' },
  },
  stats: {
    inputMean: { name: '20 documents mean input length', unit: 'tokens' },
    inputStd: { name: '20 documents input length standard deviation', unit: 'tokens' },
    closedBookInputMean: { name: 'Closed-book mean input length', unit: 'tokens' },
    closedBookInputStd: { name: 'Closed-book input length standard deviation', unit: 'tokens' },
    oracleInputMean: { name: 'Oracle mean input length', unit: 'tokens' },
    oracleInputStd: { name: 'Oracle input length standard deviation', unit: 'tokens' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const lengths = paperTables(html).map(grid).filter(t => t[1]?.[1] === 'avg \\pm stdev');
    const references = lengths.find(t => t[0]?.[1] === 'Closed-Book' && t[0]?.[3] === 'Oracle');
    const twenty = lengths.find(t => t[0]?.[3] === '20 docs');
    if (!references || !twenty) throw new Error('Lost in the Middle token tables missing');
    // Appendix A6 names each pair that uses a common tokenizer.
    const tokenizers: Record<string, string> = {
      'MPT-30B-Instruct': 'MPT-30B',
      'GPT-3.5-Turbo (16K)': 'GPT-3.5-Turbo',
      'Claude-1.3 (100K)': 'Claude-1.3',
    };
    function tokenCounts(table: string[][], model: string, column: number) {
      const rows = table.slice(2).filter(r => r[0] === (tokenizers[model] ?? model));
      const pair = rows[0]?.[column]?.match(/^(\d+(?:\.\d+)?)\s*\\pm\s*(\d+(?:\.\d+)?)$/);
      if (rows.length !== 1 || !pair || table[1]?.[column] !== 'avg \\pm stdev') {
        throw new Error('Missing input length for ' + model);
      }
      return [Number(pair[1]), Number(pair[2])];
    }
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const fig6 = figs.find((f) => /20 total retrieved documents/i.test(f));
    if (!fig6) throw new Error('Lost in the Middle Table 6 missing');

    const refMap = new Map<string, { closedBook?: number; oracle?: number }>();
    const fig1 = figs.find((f) => /Closed-book and oracle accuracy/i.test(f));
    if (fig1) {
      for (const tr of fig1.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
        const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
        if (c.length < 3 || /^Model$/i.test(c[0])) continue;
        refMap.set(c[0].trim(), { closedBook: num(c[1]), oracle: num(c[2]) });
      }
    }

    const keys = ['index0', 'index4', 'index9', 'index14', 'index19'] as const;
    const rows: LeaderboardRow[] = [];
    for (const tr of fig6.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
      if (c.length < 6 || /^Model$/i.test(c[0])) continue;
      const rawModel = c[0].trim();
      const is100k = /^Claude-1\.3\s*\(100K\)$/i.test(rawModel);
      const model = is100k
        ? 'Claude-1.3'
        : /^GPT-3\.5-Turbo$/i.test(rawModel)
          ? `${rawModel} (snapshot unspecified)`
          : rawModel;
      const setting = is100k ? '20 retrieved documents, 100K context' : '20 retrieved documents';
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      keys.forEach((k, idx) => {
        const v = num(c[1 + idx]);
        if (v !== undefined) {
          metrics[k] = v;
          vals.push(v);
        }
      });
      if (vals.length !== 5) continue;
      [metrics.inputMean, metrics.inputStd] = tokenCounts(twenty, rawModel, 3);
      [metrics.closedBookInputMean, metrics.closedBookInputStd] = tokenCounts(references, rawModel, 1);
      [metrics.oracleInputMean, metrics.oracleInputStd] = tokenCounts(references, rawModel, 3);
      const ref = refMap.get(rawModel);
      if (ref?.closedBook !== undefined) metrics.closedBook = ref.closedBook;
      if (ref?.oracle !== undefined) metrics.oracle = ref.oracle;
      const mean = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
      rows.push({ model, score: mean, setting, metrics });
    }
    if (rows.length < 5) throw new Error(`Lost in the Middle expected at least 5 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
