import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.882.pdf';

// API IDs verified from Table 6: gemini-3.1-flash-lite-preview, gemini-3.0-flash-preview, gemini-3.1-pro-preview.
const MODEL_MAP: Record<string, string> = {
  'Qwen2.5-Omni-3B': 'Qwen2.5-Omni-3B',
  'Qwen2.5-Omni-7B': 'Qwen2.5-Omni-7B',
  'OmniVinci': 'OmniVinci',
  'MiniCPM-o 4.5': 'MiniCPM-o 4.5',
  'Qwen3-Omni-Instruct': 'Qwen3-Omni-30B-A3B-Instruct',
  'Qwen2.5-VL-3B': 'Qwen2.5-VL-3B-Instruct',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Gemini 3.1 Flash-Lite': 'Gemini 3.1 Flash-Lite',
  'Gemini 3.0 Flash': 'Gemini 3 Flash',
  'Gemini 3.1 Pro': 'Gemini 3.1 Pro',
};

const board: Leaderboard = {
  benchmark: 'omnihalluc-l',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.882/',
  feed: FEED,
  terms: 'Table 2 from the OmniHalluc-L EMNLP 2026 paper (2026.emnlp-main.882, ACL Anthology, CC BY 4.0).',
  parts: {
    ti: { name: 'Temporal Inversion (TI)', group: 'Cross-Stream Temporal', unit: '%' },
    bm: { name: 'Boundary Misalignment (BM)', group: 'Cross-Stream Temporal', unit: '%' },
    sm: { name: 'Spurious Modality (SM)', group: 'Spurious Co-occurrence', unit: '%' },
    smb: { name: 'Spurious Multi-Branch (SMB)', group: 'Spurious Co-occurrence', unit: '%' },
    css: { name: 'Cross-Scene Speaker (CSS)', group: 'Long-Horizon Attribution', unit: '%' },
    cssm: { name: 'Cross-Scene Speaker Modality (CSSM)', group: 'Long-Horizon Attribution', unit: '%' },
    csic: { name: 'Cross-Scene Identity Continuity (CSIC)', group: 'Long-Horizon Attribution', unit: '%' },
    lrsc: { name: 'Long-Range Speaker Consistency (LRSC)', group: 'Long-Horizon Attribution', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /CS-Temporal\s+Spur\.\s*Co-occ\.\s+LH-Attr\./, /Table 2:\s*Strict-pair accuracy/, 4000);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+(?:AV|V)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round(Number(m[10]), 2),
        metrics: {
          ti: round(Number(m[2]), 2),
          bm: round(Number(m[3]), 2),
          sm: round(Number(m[4]), 2),
          smb: round(Number(m[5]), 2),
          css: round(Number(m[6]), 2),
          cssm: round(Number(m[7]), 2),
          csic: round(Number(m[8]), 2),
          lrsc: round(Number(m[9]), 2),
        },
      });
    }

    if (rows.length < 11) throw new Error(`omnihalluc-l: expected 11 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
