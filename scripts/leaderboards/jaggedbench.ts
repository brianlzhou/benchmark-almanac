import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1145.pdf';

function mapModel(raw: string): { model: string; setting?: string } {
  // Strip trailing citation year like "(2025)" or "(2025a)"
  let s = cleanCell(raw.replace(/\s*\(20\d{2}[a-z]?\)\s*$/i, ''));
  let setting: string | undefined;
  const sm = s.match(/\s*\((High|xHigh|Medium|Low|Thinking)\)\s*$/i);
  if (sm) {
    setting = sm[1] === 'xHigh' ? 'xHigh' : sm[1][0].toUpperCase() + sm[1].slice(1).toLowerCase();
    s = s.slice(0, sm.index).trim();
  }
  const map: Record<string, string> = {
    'Gemini-3.1-Pro': 'Gemini 3.1 Pro',
    'Gemini-3-Pro': 'Gemini 3 Pro',
  };
  return { model: map[s] ?? guardSnapshot(s), ...(setting ? { setting } : {}) };
}

const board: Leaderboard = {
  benchmark: 'jaggedbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1145/',
  feed: FEED,
  terms: 'Table 2 from the JaggedBench Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Avg@k accuracy (%) on JaggedBench capability-adjacent rewritten AIME 2025 variants (RW Avg@k, Table 2), with original AIME 2025 Avg@k, absolute and relative drops, Pass@k, and average output tokens in stats.',
  stats: {
    ogAvgAtK: { name: 'Original AIME 2025 Avg@k', unit: '%', better: 'higher' },
    deltaAvgAtK: { name: 'Absolute Avg@k Drop', unit: '%', better: 'higher' },
    relDeltaAvgAtK: { name: 'Relative Avg@k Drop', unit: '%', better: 'higher' },
    rwPassAtK: { name: 'Rewritten Pass@k', unit: '%', better: 'higher' },
    ogPassAtK: { name: 'Original Pass@k', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /OG Avg@k\s+RW Avg@k\s+∆Avg@k/, /Table 2:\s*AIME 2025 performance on Original/, 6000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+([+\-]?\d+\.\d+)\s+([+\-]?\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+([+\-]?\d+\.\d+)\s+([+\-]?\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const { model, setting } = mapModel(raw);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: Number(m[3]),
        tokens: Math.round(Number(m[11])),
        metrics: {
          ogAvgAtK: Number(m[2]),
          deltaAvgAtK: Number(m[4]),
          relDeltaAvgAtK: Number(m[5]),
          ogPassAtK: Number(m[6]),
          rwPassAtK: Number(m[7]),
        },
      });
    }
    if (rows.length < 24) throw new Error(`JaggedBench Table 2 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
