import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const s = cleanCell(raw)
    .replace(/^Claude-HaiKu-4\.5$/i, 'Claude-Haiku-4.5')
    .replace(/^Qwen-3-/i, 'Qwen3-');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'orderprobe',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.788/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.788.pdf',
  terms: 'Table 14 from the OrderProbe paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Zero-shot exact canonical ordering recovery rate across scrambled four-character expressions.',
  stats: {
    cotRecovery: { name: 'CoT Recovery Rate', unit: '%' },
    fewShotRecovery: { name: 'Few-Shot Recovery Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+Zero-shot\s+CoT\s+Few-shot/, /Table 14:\s*Recovery across prompting settings/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const left = rawLine.slice(0, 62).trimEnd();
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9._-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name) || /^Macro-average$/i.test(name)) continue;
      rows.push({
        model: normalizeModel(name),
        score: Number(m[2]),
        metrics: {
          cotRecovery: Number(m[3]),
          fewShotRecovery: Number(m[4]),
        },
      });
    }
    return rows;
  },
};

export default board;
