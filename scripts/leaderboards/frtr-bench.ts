import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.08741';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'GPT-5': 'gpt-5',
  'Claude Sonnet 4.5': 'claude-sonnet-4-5',
  'LLaMA Maverick-17B': 'llama-4-maverick',
  'GPT-OSS-120B': 'gpt-oss-120b',
};

export default {
  benchmark: 'frtr-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from FRTR-Bench (arXiv:2601.08741, Table 2), available under the arXiv perpetual non-exclusive license.',
  harnesses: 'system',
  stats: {
    latency: {
      name: 'Inference Latency',
      unit: 'seconds',
      better: 'lower',
      note: 'Average LLM inference time per query in seconds.',
    },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2\./i.test(t.caption) &&
        /FRTR-Bench/i.test(t.caption) &&
        t.rows.some((r) => /Claude Sonnet 4\.5/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('frtr-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const frtrAcc = firstNum(r[1]);
      const frtrLat = firstNum(r[2]);
      const sslAcc = firstNum(r[3]);
      const sslLat = firstNum(r[4]);
      if (
        frtrAcc === undefined ||
        frtrLat === undefined ||
        sslAcc === undefined ||
        sslLat === undefined
      ) {
        continue;
      }
      const model = KNOWN[raw] ? raw : guardSnapshot(raw);
      rows.push({
        model,
        harness: 'FRTR',
        score: round(frtrAcc * 100, 1),
        metrics: { latency: frtrLat },
      });
      rows.push({
        model,
        harness: 'SpreadsheetLLM',
        score: round(sslAcc * 100, 1),
        metrics: { latency: sslLat },
      });
    }
    if (rows.length !== 12) throw new Error(`frtr-bench: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
