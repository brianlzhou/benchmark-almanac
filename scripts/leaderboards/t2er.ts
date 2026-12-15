import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.2165.pdf';

function normalizeModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  if (s === 'DeepSeek-V3.2-Chat') return { model: 'DeepSeek-V3.2', setting: 'non-thinking' };
  if (s === 'DeepSeek-V3.2-Reasoner') return { model: 'DeepSeek-V3.2', setting: 'thinking' };
  const map: Record<string, string> = {
    'Gemini-3-Pro-Preview': 'Gemini 3 Pro',
    'Claude-3.7-Sonnet': 'Claude 3.7 Sonnet',
    'Claude-4.5-Sonnet': 'Claude Sonnet 4.5',
    'Qwen3-Max': 'Qwen3-Max',
    'GPT-5.2': 'GPT-5.2',
  };
  return { model: map[s] ?? guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 't2er',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2165/',
  feed: FEED,
  terms: 'Table 3 from the T2ER EMNLP 2026 paper (2026.emnlp-main.2165, ACL Anthology, CC BY 4.0).',
  parts: {
    duplicateCharges: { name: 'Duplicate Charges (ORA)', group: 'Task Category', unit: '%' },
    ineligibleDrugUse: { name: 'Ineligible Drug Use (ORA)', group: 'Task Category', unit: '%' },
    excessiveCharges: { name: 'Excessive Charges (ORA)', group: 'Task Category', unit: '%' },
  },
  stats: {
    avgBva: { name: 'Average Binary Violation Detection (BVA)', unit: '%', better: 'higher' },
    avgEla: { name: 'Average Exact Execution Match (ELA)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Average\s+Duplicate Charges\s+Ineligible Drug Use\s+Excessive Charges/, /Table 3:\s*Performance comparison/, 3500);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]+)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (/^Human$/i.test(raw)) continue;
      const { model, setting } = normalizeModel(raw);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(Number(m[2]), 2),
        metrics: {
          avgBva: round(Number(m[3]), 2),
          avgEla: round(Number(m[4]), 2),
          duplicateCharges: round(Number(m[5]), 2),
          ineligibleDrugUse: round(Number(m[8]), 2),
          excessiveCharges: round(Number(m[11]), 2),
        },
      });
    }

    if (rows.length < 12) throw new Error(`t2er: expected 12 rows from Table 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
