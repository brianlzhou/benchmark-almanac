import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1658.pdf';

const board: Leaderboard = {
  benchmark: 'culturaladapt-6k',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1658/',
  feed: FEED,
  terms: 'Aggregate CRAFT table from the CulturalAdapt-6K Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall aggregate CRAFT cultural adaptation score (0 to 1) across 6,000 texts, with C1 gate pass rate and C2 to C5 component scores in parts and stats.',
  parts: {
    c2Scope: { name: 'C2 Scope Score', unit: 'score' },
    c3Sub: { name: 'C3 Substitution Score', unit: 'score' },
    c4Func: { name: 'C4 Function Score', unit: 'score' },
    c5Plaus: { name: 'C5 Plausibility Score', unit: 'score' },
  },
  stats: {
    c1Gate: { name: 'C1 Integrity Gate Pass Rate', unit: '%' },
    hmScore: { name: 'Harmonic Mean (HM)', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Gate\s+Scope \(C2\)\s+Substitution \(C3\)/, /Global avg\./, 4500);
    const parsed = parsePdfRows(sec, { minNums: 17, maxNums: 17 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      if (isRefRow(r.label) || /Global/i.test(r.label)) continue;
      const n = r.nums;
      rows.push({
        model: guardSnapshot(r.label),
        score: n[16],
        metrics: {
          c1Gate: n[0],
          c2Scope: n[6],
          c3Sub: n[7],
          c4Func: n[11],
          c5Plaus: n[14],
          hmScore: n[15],
        },
      });
    }
    if (rows.length < 8) throw new Error('CulturalAdapt-6K table parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
