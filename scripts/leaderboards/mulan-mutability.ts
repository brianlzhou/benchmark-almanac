import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2024.naacl-short.67.pdf';

const MODEL_MAP: Record<string, string> = {
  LLaMA: 'LLaMA-7B',
  Alpaca: 'Alpaca-7B',
  'LLama-2': 'Llama-2-7B',
  'LLama-2Chat': 'Llama-2-7B-Chat',
  Falcon: 'Falcon-7B',
  FalconInstr: 'Falcon-7B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'mulan-mutability',
  static: 'paper',
  url: 'https://aclanthology.org/2024.naacl-short.67/',
  feed: FEED,
  terms: 'Table 1 from the MuLan NAACL 2024 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean F1 score (%) averaged across Immutable-1, Immutable-N, and Mutable relational queries from Table 1, with per-relation-type F1 in parts.',
  parts: {
    immutable1F1: { name: 'Immutable-1 F1', unit: '%' },
    immutableNF1: { name: 'Immutable-N F1', unit: '%' },
    mutableF1: { name: 'Mutable F1', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Immutable-1\s+Immutable-N\s+Mutable/, /Table 1:\s*Average F1 score/, 3000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const left = line.slice(0, 62);
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9\-]+)\s+(\d+\.\d+)\s+\d+\.\d+\s+(\d+\.\d+)\s+\d+\.\d+\s+(\d+\.\d+)\s+\d+\.\d+/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const f1a = Number(m[2]), f1b = Number(m[3]), f1c = Number(m[4]);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round((f1a + f1b + f1c) / 3, 2),
        metrics: { immutable1F1: f1a, immutableNF1: f1b, mutableF1: f1c },
      });
    }
    if (rows.length < 6) throw new Error('MuLan Table 1 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
