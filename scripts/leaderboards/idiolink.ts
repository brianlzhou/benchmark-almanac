import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1912.pdf';

const MODEL_MAP: Record<string, string> = {
  'BGE-M3 (Dense)': 'BGE-M3',
  'Qwen3-Embedding0.6B': 'Qwen3-Embedding-0.6B',
  'Qwen3-Embedding4B': 'Qwen3-Embedding-4B',
  'Qwen3-Embedding8B': 'Qwen3-Embedding-8B',
  E5Mistral: 'E5-Mistral-7B-Instruct',
  'Multilingual-E5large-instruct': 'multilingual-e5-large-instruct',
  'Nomic-v2': 'nomic-embed-text-v2',
};

const board: Leaderboard = {
  benchmark: 'idiolink',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1912/',
  feed: FEED,
  terms: 'Table 2 from the IdioLink EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean zero-shot sentence-embedding nDCG@10 score (0 to 100) averaged across without-instructions and with-instructions settings on IdioLink (Table 2), with span-embedding nDCG@10 and R-Precision in stats.',
  parts: {
    noInstrNdcg: { name: 'Without Instructions nDCG@10 (Sentence)', unit: 'score' },
    withInstrNdcg: { name: 'With Instructions nDCG@10 (Sentence)', unit: 'score' },
  },
  stats: {
    spanNoInstrNdcg: { name: 'Without Instructions nDCG@10 (Span)', unit: 'score', better: 'higher' },
    spanWithInstrNdcg: { name: 'With Instructions nDCG@10 (Span)', unit: 'score', better: 'higher' },
    noInstrRPrec: { name: 'Without Instructions R-Precision (Sentence)', unit: 'score', better: 'higher' },
    withInstrRPrec: { name: 'With Instructions R-Precision (Sentence)', unit: 'score', better: 'higher' },
    spanNoInstrRPrec: { name: 'Without Instructions R-Precision (Span)', unit: 'score', better: 'higher' },
    spanWithInstrRPrec: { name: 'With Instructions R-Precision (Span)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /without instructions\s+with instructions/, /Table 2:\s*Zero-shot results on the IdioLink/, 5500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:No-Instruct|Instruction)?\s*([A-Za-z][A-Za-z0-9.\-_ ()]{2,34}?)\s{2,}(?:\d+(?:\.\d+)?[MB])\s+(\d+\.\d+)[▲▽]?\s+(\d+\.\d+)[▲▽]?\s+(\d+\.\d+)[▲▽]?\s+(\d+\.\d+)[▲▽]?\s+(\d+\.\d+)[▲▽]?\s+(\d+\.\d+)[▲▽]?\s+(\d+\.\d+)[▲▽]?\s+(\d+\.\d+)[▲▽]?\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const v = m.slice(2, 10).map(Number);
      // v: 0=noInstrRP_sent, 1=noInstrRP_span, 2=noInstrNDCG_sent, 3=noInstrNDCG_span,
      //    4=withInstrRP_sent, 5=withInstrRP_span, 6=withInstrNDCG_sent, 7=withInstrNDCG_span
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round((v[2] + v[6]) / 2, 2),
        metrics: {
          noInstrNdcg: v[2],
          withInstrNdcg: v[6],
          spanNoInstrNdcg: v[3],
          spanWithInstrNdcg: v[7],
          noInstrRPrec: v[0],
          spanNoInstrRPrec: v[1],
          withInstrRPrec: v[4],
          spanWithInstrRPrec: v[5],
        },
      });
    }
    if (rows.length < 20) throw new Error(`IdioLink Table 2 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
