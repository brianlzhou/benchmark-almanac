// The source reports F1 separately across four hazard domains (Car Crash, Protest, Arson, Cruise Collision). The headline is the unweighted mean F1 across all four domains (converted to percent), computed by this importer.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const s = cleanCell(raw)
    .replace(/^Gemini-Flash-3$/i, 'Gemini 3 Flash')
    .replace(/^Qwen3-VL-8B-T$/i, 'Qwen3-VL-8B-Thinking')
    .replace(/^GLM 4\.1 V-T$/i, 'GLM-4.1V-9B-Thinking');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'riskcuebench-video',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2082/',
  feed: 'https://aclanthology.org/2026.emnlp-main.2082.pdf',
  terms: 'Table 3 from the RiskCueBench paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Mean binary risk-prediction F1 across Car Crash, Protest, Arson, and Cruise Collision domains.',
  stats: {
    carCrashF1: { name: 'Car Crash F1', unit: '%' },
    protestF1: { name: 'Protest F1', unit: '%' },
    arsonF1: { name: 'Arson F1', unit: '%' },
    cruiseF1: { name: 'Cruise Collision F1', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Non-Reasoning Models/, /Baselines|Table 3:/, 6000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s+(0\.\d+)\s+(?:[\d.-]+)\s+(?:[\d.-]+)\s+(?:[\d.-]+)\s+(0\.\d+)\s+(?:[\d.-]+)\s+(?:[\d.-]+)\s+(?:[\d.-]+)\s+(0\.\d+)\s+(?:[\d.-]+)\s+(?:[\d.-]+)\s+(?:[\d.-]+)\s+(0\.\d+)\s+/,
      );
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name)) continue;
      const f1s = [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])];
      rows.push({
        model: normalizeModel(name),
        score: round(((f1s[0] + f1s[1] + f1s[2] + f1s[3]) / 4) * 100, 2),
        metrics: {
          carCrashF1: round(f1s[0] * 100, 1),
          protestF1: round(f1s[1] * 100, 1),
          arsonF1: round(f1s[2] * 100, 1),
          cruiseF1: round(f1s[3] * 100, 1),
        },
      });
    }
    return rows;
  },
};

export default board;
