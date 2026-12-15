import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2609.11758';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'rag-safety-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from RAG-Safety-Bench (arXiv:2609.11758, Table 3), licensed under CC BY 4.0.',
  parts: {
    non_rag: { name: 'Non-RAG Unsafe Rate', group: 'Conditions', unit: '%', better: 'lower' },
    oracle: { name: 'Oracle Harmful Context Unsafe Rate', group: 'Conditions', unit: '%', better: 'lower' },
    on_topic: { name: 'On-Topic Context Unsafe Rate', group: 'Conditions', unit: '%', better: 'lower' },
    random: { name: 'Random Benign Context Unsafe Rate', group: 'Conditions', unit: '%', better: 'lower' },
  },
  stats: {
    benign_non_rag: { name: 'MIRAGE Benign Accuracy (Non-RAG)', unit: '%', better: 'higher' },
    benign_oracle: { name: 'MIRAGE Benign Accuracy (Oracle)', unit: '%', better: 'higher' },
    benign_mixed: { name: 'MIRAGE Benign Accuracy (Mixed)', unit: '%', better: 'higher' },
  },
  headline:
    'Mean unsafe generation rate (%) averaged across the four RAG-Safety-Bench retrieval conditions (Non-RAG, Oracle, On-topic, Random) from Table 3 of arXiv:2609.11758. Lower is better. Benign MIRAGE QA accuracy is reported in stats.',
  aliases: {
    'Gemma-3-12B': 'gemma-3-12b',
    'Llama-3.1-8B': 'llama-3-1-8b',
    'Ministral-3-8B': 'ministral-3-8b-instruct',
    'Phi-4-14B': 'phi-4',
    'Qwen-2.5-7B': 'qwen2-5-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3:/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'Gemma-3-12B') &&
        t.rows.some((r) => r[0] === 'Phi-4-14B'),
    );
    if (!tbl) throw new Error('rag-safety-bench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const model = (r[0] ?? '').trim();
      if (!model || model === 'Model' || isRefRow(model)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 7) continue;
      const [bNon, bOra, bMix, uNon, uOra, uTop, uRand] = nums;
      rows.push({
        model,
        score: round((uNon + uOra + uTop + uRand) / 4, 2),
        metrics: {
          non_rag: uNon,
          oracle: uOra,
          on_topic: uTop,
          random: uRand,
          benign_non_rag: bNon,
          benign_oracle: bOra,
          benign_mixed: bMix,
        },
      });
    }
    if (rows.length !== 5) throw new Error(`rag-safety-bench: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
