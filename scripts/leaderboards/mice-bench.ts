import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/luo26ak/luo26ak.pdf';

function parseMiceTable(sec: string, expectedCols: number): Map<string, number> {
  const out = new Map<string, number>();
  const pat = new RegExp('^\\s*([A-Za-z][A-Za-z0-9.\\s\\-\\[\\]]+?)\\s+((?:\\d+\\.\\d{2}\\s+){' + (expectedCols - 1) + '}\\d+\\.\\d{2})\\s*$');
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(pat);
    if (!m) continue;
    const label = m[1].replace(/\s+/g, ' ').trim();
    if (isRefRow(label)) continue;
    const nums = m[2].trim().split(/\s+/).map(Number);
    out.set(label, nums[nums.length - 1]);
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'mice-bench',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/luo26ak.html',
  feed: FEED,
  terms: 'Tables 2, 3, and 4 from the MICE-Bench ICML 2026 paper (PMLR v306, CC BY 4.0).',
  headline: 'Mean overall score (0 to 10) averaged across Multi-Reference Creation (Table 2), Local Editing (Table 3), and Global Editing (Table 4), with per-track overall scores in parts.',
  parts: {
    creationOverall: { name: 'Multi-Reference Creation Overall', unit: 'score' },
    localEditOverall: { name: 'Multi-Reference Local Editing Overall', unit: 'score' },
    globalEditOverall: { name: 'Multi-Reference Global Editing Overall', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t2 = sliceBetween(text, /Table 2\.\s*Quantitative comparison results on multi-reference creation/, /Table 3\./, 4500);
    const t3 = sliceBetween(text, /Table 3\.\s*Quantitative comparison on multi-reference editing \(local\)/, /Table 4\./, 5500);
    const t4 = sliceBetween(text, /Table 4\.\s*Quantitative comparison on multi-reference editing \(global\)/, /Reference\s+FLUX|4\.\s*Analysis|5\.\s*Conclusion|Figure\s+\d+/, 5500);

    const m2 = parseMiceTable(t2, 7);
    const m3 = parseMiceTable(t3, 17);
    const m4 = parseMiceTable(t4, 17);

    const rows: LeaderboardRow[] = [];
    for (const [label, c] of m2) {
      const l = m3.get(label);
      const g = m4.get(label);
      if (l === undefined || g === undefined) continue;
      rows.push({
        model: guardSnapshot(label),
        score: round((c + l + g) / 3, 2),
        metrics: { creationOverall: c, localEditOverall: l, globalEditOverall: g },
      });
    }
    if (rows.length < 12) throw new Error('MICE-Bench parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
