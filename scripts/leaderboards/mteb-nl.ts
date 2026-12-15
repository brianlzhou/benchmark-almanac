import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.1236.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2509.12340';

export default {
  benchmark: 'mteb-nl',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MTEB-NL (ACL Anthology 2026.findings-acl.1236, Table 1), licensed under CC BY 4.0.',
  parts: {
    classification: { name: 'Classification', group: 'Task', unit: 'score', better: 'higher' },
    multilabel_classification: { name: 'Multilabel Classification', group: 'Task', unit: 'score', better: 'higher' },
    pair_classification: { name: 'Pair Classification', group: 'Task', unit: 'score', better: 'higher' },
    reranking: { name: 'Reranking', group: 'Task', unit: 'score', better: 'higher' },
    retrieval: { name: 'Retrieval', group: 'Task', unit: 'score', better: 'higher' },
    clustering: { name: 'Clustering', group: 'Task', unit: 'score', better: 'higher' },
    sts: { name: 'Semantic Textual Similarity', group: 'Task', unit: 'score', better: 'higher' },
  },
  stats: {
    avg_dataset: { name: 'Mean Across Datasets', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean score across the seven MTEB-NL task categories (AvgT) from Table 1 of the MTEB-NL paper (ACL Anthology 2026.findings-acl.1236), alongside dataset-level mean (AvgD) and all seven category scores.',
  aliases: {
    'Qwen3-Embedding-4B': 'qwen3-embedding-4b',
    'Qwen3-Embedding-0.6B': 'qwen3-embedding-0-6b',
    'bge-m3': 'bge-m3',
    'jina-embeddings-v3': 'jina-embeddings-v3',
    'Arctic-embed-l-v2.0': 'snowflake-arctic-embed-l-v2-0',
    'multilingual-e5-small': 'multilingual-e5-small',
    'multilingual-e5-base': 'multilingual-e5-base',
    LaBSE: 'labse',
    'XLM-R-base': 'xlm-r-base',
    'XLM-R-large': 'xlm-r-large',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Prm\s+Cls\s+MCls\s+PCls\s+Rrnk\s+Rtr\s+Clust\s+STS\s+AvgD\s+AvgT/i,
      /Table 1:\s*Results on MTEB-NL for self-supervised/i,
      8000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}(?:-|(?:\d+(?:\.\d+)?[MB]))\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = cleanCell(m[1]).replace(/[†‡]+$/g, '').trim();
      if (/^(?:Num\.|Prm)/i.test(rawName)) continue;
      const [cls, mcls, pcls, rrnk, rtr, clust, sts, avgD, avgT] = m.slice(2, 11).map(Number);
      rows.push({
        model: guardSnapshot(rawName),
        score: avgT,
        metrics: {
          classification: cls,
          multilabel_classification: mcls,
          pair_classification: pcls,
          reranking: rrnk,
          retrieval: rtr,
          clustering: clust,
          sts,
          avg_dataset: avgD,
        },
      });
    }
    if (rows.length < 35) throw new Error(`mteb-nl: expected >=35 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
