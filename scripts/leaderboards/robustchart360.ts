import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-industry.165.pdf';

const board: Leaderboard = {
  benchmark: 'robustchart360',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-industry.165/',
  feed: FEED,
  terms: 'Tables 1 and 2 from the RobustChart360 EMNLP 2026 Industry Track paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean perturbed chart-QA accuracy (%) averaged across all eight perturbation conditions in Tables 1 and 2, with per-perturbation accuracy in parts.',
  parts: {
    mismatch: { name: 'Caption/Annotation Mismatch', unit: '%' },
    nonExpert: { name: 'Non-Expert Prompt', unit: '%' },
    informal: { name: 'Informal Prompt', unit: '%' },
    modalityAug: { name: 'Augmented Modality Gap', unit: '%' },
    quarterRes: { name: 'Quarter Resolution', unit: '%' },
    mobileDark: { name: 'Mobile Dark Mode', unit: '%' },
    themeDark: { name: 'Theme Dark Mode', unit: '%' },
    themeGray: { name: 'Theme Gray Mode', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t1 = sliceBetween(text, /Orig\.\s+Mismatch\s+∆rob\s+Orig\.\s+Expert/, /Table 1:\s*Textual and cross-modal/, 5000);
    const t2 = sliceBetween(text, /Orig\.\s+Half\s+Third\s+Quarter\s+∆rob\s+Light\s+Dark/, /Table 2:\s*Textual and cross-modal/, 5000);
    const r1 = parsePdfRows(t1, { minNums: 13, maxNums: 13 });
    const r2 = new Map(parsePdfRows(t2, { minNums: 13, maxNums: 13 }).map((r) => [r.label, r.nums]));

    const rows: LeaderboardRow[] = [];
    for (const r of r1) {
      if (isRefRow(r.label)) continue;
      const n2 = r2.get(r.label);
      if (!n2) continue;
      const n1 = r.nums;
      const mismatch = n1[1], nonExpert = n1[5], informal = n1[8], modalityAug = n1[11];
      const quarterRes = n2[3], mobileDark = n2[6], themeDark = n2[9], themeGray = n2[11];
      const vals = [mismatch, nonExpert, informal, modalityAug, quarterRes, mobileDark, themeDark, themeGray];
      rows.push({
        model: guardSnapshot(r.label),
        score: round(vals.reduce((a, b) => a + b, 0) / vals.length, 2),
        metrics: { mismatch, nonExpert, informal, modalityAug, quarterRes, mobileDark, themeDark, themeGray },
      });
    }
    if (rows.length < 14) throw new Error('RobustChart360 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
