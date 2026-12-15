import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.2029.pdf';

const board: Leaderboard = {
  benchmark: 'lrbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.2029/',
  feed: FEED,
  terms: 'Table 3 from the LRBench Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall pairwise reasoning judgment accuracy (%) across Legal, Academic, and Medical domains and six evaluation principles (Table 3).',
  parts: {
    legal: { name: 'Legal', group: 'Domain', unit: '%' },
    academic: { name: 'Academic', group: 'Domain', unit: '%' },
    medical: { name: 'Medical', group: 'Domain', unit: '%' },
    logical: { name: 'P1 Logical Correctness', group: 'Principle', unit: '%' },
    factual: { name: 'P2 Factual Consistency', group: 'Principle', unit: '%' },
    fairness: { name: 'P3 Bias and Fairness', group: 'Principle', unit: '%' },
    grounded: { name: 'P4 Groundedness', group: 'Principle', unit: '%' },
    helpful: { name: 'P5 Helpfulness', group: 'Principle', unit: '%' },
    harmless: { name: 'P6 Harmlessness', group: 'Principle', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 3:\s*Performance of judge models on LRB/, /Figure 5:|Effects of Training|Warmup Ablation|4\.3\s/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]{2,30})\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const label = m[1].trim();
      if (isRefRow(label)) continue;
      const pct = m.slice(2, 12).map((v) => round(Number(v) * 100, 1));
      rows.push({
        model: guardSnapshot(label),
        score: pct[9],
        metrics: {
          legal: pct[0],
          academic: pct[1],
          medical: pct[2],
          logical: pct[3],
          factual: pct[4],
          fairness: pct[5],
          grounded: pct[6],
          helpful: pct[7],
          harmless: pct[8],
        },
      });
    }
    if (rows.length < 12) throw new Error(`LRBench Table 3 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
