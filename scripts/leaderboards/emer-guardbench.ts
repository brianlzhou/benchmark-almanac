import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'emer-guardbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1205/',
  feed: 'https://aclanthology.org/2026.emnlp-main.1205.pdf',
  terms: 'Table 2 from the EmerGuardBench paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Harm F1 (HF1) on the shared IID emergency-instruction auditing test set (n=6,000).',
  stats: {
    orrBenign: { name: 'Benign Over-Refusal Rate', unit: '%', better: 'lower' },
    orrIid: { name: 'IID Over-Refusal Rate', unit: '%', better: 'lower' },
    cc: { name: 'Compliance Coverage', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /ORRbenign ↓\s+ORRIID ↓\s+HF1↑/, /Table 2:\s*Unified comparison/, 6000);
    const parsed = parsePdfRows(sec, { minNums: 5, maxNums: 5 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const m = r.label.match(/^(DeepSeek-V3\.2|Kimi-K2\.5|GLM-5|Qwen3-8B)\s*(.*)$/i);
      if (!m) continue;
      const base = m[1];
      const rest = m[2].replace(/^\+\s*/, '').replace(/^\((.*)\)$/, '$1').trim();
      rows.push({
        model: guardSnapshot(base),
        ...(rest ? { setting: rest } : {}),
        score: r.nums[2],
        metrics: {
          orrBenign: r.nums[0],
          orrIid: r.nums[1],
          cc: r.nums[3],
        },
      });
    }
    return rows;
  },
};

export default board;
