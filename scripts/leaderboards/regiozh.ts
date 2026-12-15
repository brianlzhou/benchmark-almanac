import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.793.pdf';

// Exact model names documented in Table 8 of the RegioZH paper.
const MODEL_MAP: Record<string, string> = {
  'Qwen3-30B': 'Qwen3-30B-A3B',
  'Ernie-4.5': 'ERNIE-4.5-21B',
  'Baichuan-M2': 'Baichuan-M2-32B',
  'SEA-LION-27B': 'SEA-LION-v4-27B',
};

const board: Leaderboard = {
  benchmark: 'regiozh',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.793/',
  feed: FEED,
  terms: 'Table 1 from the RegioZH Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean zero-shot accuracy (%) averaged across all five Chinese-speaking regions from Table 1, with per-region accuracy in parts.',
  parts: {
    malaysia: { name: 'Malaysia', unit: '%' },
    hongKong: { name: 'Hong Kong', unit: '%' },
    mainland: { name: 'Mainland China', unit: '%' },
    singapore: { name: 'Singapore', unit: '%' },
    taiwan: { name: 'Taiwan', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+Malaysia\s+Hong Kong\s+Mainland\s+Singapore\s+Taiwan/, /Table 1:\s*Model zero-shot performance/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(\d+\.\d+)\s+\d+\.\d+\s+\[[^\]]+\]\s+(\d+\.\d+)\s+\d+\.\d+\s+\[[^\]]+\]\s+(\d+\.\d+)\s+\d+\.\d+\s+\[[^\]]+\]\s+(\d+\.\d+)\s+\d+\.\d+\s+\[[^\]]+\]\s+(\d+\.\d+)\s+\d+\.\d+\s+\[[^\]]+\]/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const my = Number(m[2]), hk = Number(m[3]), ml = Number(m[4]), sg = Number(m[5]), tw = Number(m[6]);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round((my + hk + ml + sg + tw) / 5, 2),
        metrics: { malaysia: my, hongKong: hk, mainland: ml, singapore: sg, taiwan: tw },
      });
    }
    if (rows.length < 10) throw new Error('RegioZH Table 1 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
