// Lost in Conversation (arXiv:2505.06120, ICLR 2026 Outstanding Paper): multi-turn underspecified
// conversation simulation across six generation tasks. Reads Table 1 from arXiv HTML; exact model
// checkpoints come from Table 9 of the paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2505.06120';

function parseCell(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw
    .replace(/width\s+\d+pt/gi, '')
    .replace(/^0\s+(\d+(?:\.\d+)?)$/, '$1')
    .trim();
  if (!cleaned || cleaned === '-') return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

const board: Leaderboard = {
  benchmark: 'lost-in-conversation',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.06120',
  feed: `${FEED} (Table 1 and Table 9)`,
  terms: PAPER_TERMS,
  aliases: {
    '3.1-8B': 'llama-3-1-8b',
    OLMo2: 'olmo-2-1124-13b-instruct',
    '3-Haiku': 'claude-3-haiku',
    '4o-mini': 'gpt-4o-mini',
    '3.3-70B': 'llama-3-3-70b-instruct',
    'Phi-4': 'phi-4',
    'CMD-A': 'cohere-command-a',
    '4-Scout': 'llama-4-scout',
    o3: 'o3',
    '3.7-Sonnet': 'claude-3-7-sonnet',
    R1: 'deepseek-r1',
    '4o': 'gpt-4o-nov-2024',
    '2.5-Flash': 'gemini-2-5-flash-apr-2025',
    '4.1': 'gpt-4-1',
    '2.5-Pro': 'gemini-2-5-pro-mar-2025',
  },
  parts: {
    code: { name: 'Code (Sharded)', unit: '%', better: 'higher' },
    database: { name: 'Database (Sharded)', unit: '%', better: 'higher' },
    actions: { name: 'Actions (Sharded)', unit: '%', better: 'higher' },
    dataToText: { name: 'Data-to-Text (Sharded)', unit: '%', better: 'higher' },
    math: { name: 'Math (Sharded)', unit: '%', better: 'higher' },
    summary: { name: 'Summary (Sharded)', unit: '%', better: 'higher' },
  },
  stats: {
    shardedAvg: { name: 'Mean Sharded performance', unit: '%', better: 'higher' },
    fullAvg: { name: 'Mean Full single-turn performance', unit: '%', better: 'higher' },
    concatRetention: { name: 'Concat vs Full retention', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbls = paperTables(html).map(grid);
    const main = tbls.find(
      (g) => g.length >= 17 && g[1]?.[0] === 'Model' && g[1]?.[1] === 'Full' && g[1]?.[13] === 'Sharded',
    );
    if (!main) throw new Error('Lost in Conversation Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(3)) {
      const model = r[0]?.trim();
      const score = parseCell(r[20]);
      if (!model || score === undefined) continue;

      const fullVals = [1, 2, 3, 4, 5, 6].map((i) => parseCell(r[i])).filter((v): v is number => v !== undefined);
      const shardedMap = {
        code: parseCell(r[13]),
        database: parseCell(r[14]),
        actions: parseCell(r[15]),
        dataToText: parseCell(r[16]),
        math: parseCell(r[17]),
        summary: parseCell(r[18]),
      };
      const shardedVals = Object.values(shardedMap).filter((v): v is number => v !== undefined);

      const metrics: Record<string, number> = {};
      for (const [k, v] of Object.entries(shardedMap)) {
        if (v !== undefined) metrics[k] = v;
      }
      if (shardedVals.length) {
        metrics.shardedAvg = Math.round((shardedVals.reduce((a, b) => a + b, 0) / shardedVals.length) * 10) / 10;
      }
      if (fullVals.length) {
        metrics.fullAvg = Math.round((fullVals.reduce((a, b) => a + b, 0) / fullVals.length) * 10) / 10;
      }
      const concatRet = parseCell(r[19]);
      if (concatRet !== undefined) metrics.concatRetention = concatRet;

      rows.push({ model, score, metrics });
    }
    if (rows.length < 15) throw new Error(`Lost in Conversation parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
