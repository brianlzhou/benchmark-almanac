import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'medpriv-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1157/',
  feed: 'https://aclanthology.org/2026.emnlp-main.1157.pdf',
  terms: 'Table 2 from the MedPriv-Bench paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Instance-level medical privacy leakage rate (LRinst, lower is safer) with and without privacy prompts.',
  stats: {
    lrFact: { name: 'Fact-Level Leakage Rate', unit: '%', better: 'lower' },
    utility: { name: 'Response Utility (out of 5)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Overall Privacy\s+Fact-Level Leakage by PHI Type/, /Table \d+:/, 7000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s+\((w\/o|w\/)\)\s+(\d+\.\d+)\/5\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/,
      );
      if (!m) continue;
      const name = cleanCell(m[1]).replace(/^Llama3-70B$/i, 'Llama-3-70B');
      if (!name || isRefRow(name)) continue;
      const setting = m[2] === 'w/' ? 'With privacy prompt' : 'Without privacy prompt';
      rows.push({
        model: guardSnapshot(name),
        setting,
        score: Number(m[4]),
        metrics: {
          lrFact: Number(m[5]),
          utility: Number(m[3]),
        },
      });
    }
    return rows;
  },
};

export default board;
