import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'profinr',
  static: 'paper',
  harnesses: 'system',
  url: 'https://proceedings.mlr.press/v306/huang26ap.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/huang26ap/huang26ap.pdf',
  terms: 'Table 3 from the ProFinR paper in ICML 2026 (PMLR v306).',
  headline: 'Total Score across L1, L2, and L3 professional finance reasoning workflows.',
  stats: {
    l1Acc: { name: 'L1 Accuracy', unit: '%' },
    l2Acc: { name: 'L2 Accuracy', unit: '%' },
    l3Acc: { name: 'L3 Accuracy', unit: '%' },
    macroAvg: { name: 'Level Macro Average', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 3\.\s*Comparative Evaluation of LLMs on ProFinR/, /4\.\s*Experiment/, 8000);
    const rows: LeaderboardRow[] = [];
    let isAgent = false;
    for (const line of sec.split(/\r?\n/)) {
      if (/Ours\s*\(ProFinAgent\)/i.test(line)) {
        isAgent = true;
        continue;
      }
      const m = line.match(
        /^\s*(.+?)\s{2,}(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%/,
      );
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name)) continue;
      rows.push({
        model: guardSnapshot(name),
        ...(isAgent ? { harness: 'ProFinAgent' } : {}),
        score: Number(m[6]),
        metrics: {
          l1Acc: Number(m[2]),
          l2Acc: Number(m[3]),
          l3Acc: Number(m[4]),
          macroAvg: Number(m[5]),
        },
      });
    }
    return rows;
  },
};

export default board;
