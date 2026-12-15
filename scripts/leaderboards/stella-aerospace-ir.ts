import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2601.03496';

const board: Leaderboard = {
  benchmark: 'stella-aerospace-ir',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'arXiv.org perpetual non-exclusive license (arXiv:2601.03496)',
  headline: 'Overall English retrieval nDCG@10 (0 to 1 score) across aerospace query intents on STELLA (Tables 6 and 7)',
  parts: {
    enTcqAvg: { name: 'English TCQ Avg', group: 'English Retrieval', unit: 'score', better: 'higher' },
    enTaqAvg: { name: 'English TAQ Avg', group: 'English Retrieval', unit: 'score', better: 'higher' },
    xlAllAvg: { name: 'Cross-Lingual Overall', group: 'Cross-Lingual Retrieval', unit: 'score', better: 'higher' },
    xlTcqAvg: { name: 'Cross-Lingual TCQ Avg', group: 'Cross-Lingual Retrieval', unit: 'score', better: 'higher' },
    xlTaqAvg: { name: 'Cross-Lingual TAQ Avg', group: 'Cross-Lingual Retrieval', unit: 'score', better: 'higher' },
  },
  stats: {
    termGap: { name: 'TCQ minus TAQ Gap', unit: 'score', better: 'lower' },
  },
  aliases: {
    'Arctic-Embed-2.0-L': 'snowflake-arctic-embed-l-v2-0',
    'BGE-M3': 'bge-m3',
    'Qwen3-Embedding': 'qwen3-embedding-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t6 = tables.find((t) => /Table 6:/i.test(t.caption) && /STELLA/i.test(t.caption));
    const t7 = tables.find((t) => /Table 7:/i.test(t.caption) && /cross-lingual retrieval/i.test(t.caption));
    if (!t6 || !t7) throw new Error('STELLA Tables 6 and 7 not found');

    const skip = (m: string) =>
      !m || /^(Model|Lexical Baseline|BM25|Encoder-only|Decoder-only)/i.test(m);

    const xlByModel = new Map<string, { all: number; tcq: number; taq: number }>();
    for (const r of t7.rows) {
      const m = r[0]?.trim() ?? '';
      if (skip(m)) continue;
      const all = firstNum(r[2]);
      const tcq = firstNum(r[9]);
      const taq = firstNum(r[16]);
      if (all !== undefined && tcq !== undefined && taq !== undefined) {
        xlByModel.set(m, { all, tcq, taq });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t6.rows) {
      const m = r[0]?.trim() ?? '';
      if (skip(m)) continue;
      const overall = firstNum(r[1]);
      const gap = firstNum(r[2]);
      const enTcq = firstNum(r[8]);
      const enTaq = firstNum(r[14]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      if (enTcq !== undefined) metrics.enTcqAvg = enTcq;
      if (enTaq !== undefined) metrics.enTaqAvg = enTaq;
      if (gap !== undefined) metrics.termGap = gap;
      const xl = xlByModel.get(m);
      if (xl) {
        metrics.xlAllAvg = xl.all;
        metrics.xlTcqAvg = xl.tcq;
        metrics.xlTaqAvg = xl.taq;
      }

      rows.push({
        model: m,
        score: overall,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
