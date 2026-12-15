import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.341.pdf';

// Exact model checkpoints documented in Table 6 caption of the EMNLP 2026 RealFin paper.
const MODEL_MAP: Record<string, string> = {
  Claude: 'Claude Sonnet 4.5',
  GPT: 'GPT-5.1',
  Gemini: 'Gemini 3 Pro',
  Qwen: 'Qwen-Max (snapshot unspecified)',
  DeepSeek: 'DeepSeek-V3.2',
  Doubao: 'Doubao-Seed-1.6',
  Kimi: 'Kimi K2 (snapshot unspecified)',
};

const board: Leaderboard = {
  benchmark: 'realfin',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.341/',
  feed: FEED,
  terms: 'Table 6 from the RealFin Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Outcome accuracy (%) under the package-routing progressive-disclosure harness (Table 6), with full-palette and BM25 flat ReAct baselines in stats.',
  stats: {
    pkgOsr: { name: 'Package-route Orchestration Success (OSR)', unit: '%' },
    pkgPps: { name: 'Package-route Parameter Planning (PPS)', unit: '%' },
    pkgRss: { name: 'Package-route Recovery Success (RSS)', unit: '%' },
    fullAcc: { name: 'Full Flat-Palette ReAct Baseline ACC', unit: '%' },
    bm25Acc: { name: 'BM25 Flat-Palette ReAct Baseline ACC', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 6:\s*Model performance across exposure/, /Unfair oracle-guided/, 5000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(Claude|GPT|Gemini|Qwen|DeepSeek|Doubao|Kimi)\s+([\d.\s]+)$/);
      if (!m) continue;
      const n = m[2].trim().split(/\s+/).map(Number);
      if (n.length !== 24) continue;
      rows.push({
        model: guardSnapshot(MODEL_MAP[m[1]]),
        score: n[20],
        metrics: {
          pkgOsr: n[21],
          pkgPps: n[22],
          pkgRss: n[23],
          fullAcc: n[0],
          bm25Acc: n[4],
        },
      });
    }
    if (rows.length < 7) throw new Error('RealFin Table 6 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
