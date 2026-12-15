import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-industry.204.pdf';

const MODEL_MAP: Record<string, string> = {
  Presidio: 'Presidio',
  GLiNER: 'GLiNER',
  'OpenAI Privacy Filter': 'OpenAI Privacy Filter',
  'GPT-4.1': 'GPT-4.1',
  'Claude Sonnet 4.6': 'Claude Sonnet 4.6',
};

const board: Leaderboard = {
  benchmark: 'redact-pii',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-industry.204/',
  feed: FEED,
  terms: 'Table 1 from the REDACT EMNLP 2026 Industry Track paper (2026.emnlp-industry.204, ACL Anthology, CC BY 4.0).',
  stats: {
    macroF1: { name: 'Macro-F1 (51 Entity Types)', unit: 'score', better: 'higher' },
    exactMicroF1: { name: 'Exact-Overlap Micro-F1', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Detector\s+Partial\s+Macro\s+Exact/,
      /Table 1:\s*Aggregate detector performance on the locked/,
      2500,
    );
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const left = rawLine.slice(0, 62);
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9.\- (),]+?)\s+(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)\s*$/);
      if (!m) continue;
      const raw = m[1].replace(/\s*\([^)]*$/, '').replace(/\s*\([^)]*\)/g, '').trim();
      if (isRefRow(raw)) continue;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: Number(m[2]),
        metrics: {
          macroF1: Number(m[3]),
          exactMicroF1: Number(m[4]),
        },
      });
    }
    if (rows.length < 5) throw new Error('REDACT Table 1 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
