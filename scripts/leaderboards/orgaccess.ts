import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1700.pdf';

const board: Leaderboard = {
  benchmark: 'orgaccess',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.19165',
  feed: FEED,
  terms: 'Table 4 from the OrgAccess EMNLP 2026 paper (2026.emnlp-main.1700, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean Macro-F1 across the Easy, Medium, and Hard difficulty splits from Table 4, with per-split Macro-F1 in parts and per-split accuracy in stats.',
  aliases: {
    'Phi-4-14B': 'phi-4',
    'Mistral-Small-3.1-24B': 'mistral-small-3-1',
  },
  parts: {
    easyF1: { name: 'Easy Macro-F1', group: 'Difficulty', unit: 'score' },
    mediumF1: { name: 'Medium Macro-F1', group: 'Difficulty', unit: 'score' },
    hardF1: { name: 'Hard Macro-F1', group: 'Difficulty', unit: 'score' },
  },
  stats: {
    easyAcc: { name: 'Easy Accuracy', unit: 'score', better: 'higher' },
    mediumAcc: { name: 'Medium Accuracy', unit: 'score', better: 'higher' },
    hardAcc: { name: 'Hard Accuracy', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Table 4:\s*Performance falls sharply as constraints compose/,
      /Table 5:\s*GPT-4o disproportionately/i,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(0\.\d+)\s*±\s*0\.\d+\s+(0\.\d+)\s*±\s*0\.\d+\s+(0\.\d+)\s*±\s*0\.\d+\s+(0\.\d+)\s*±\s*0\.\d+\s+(0\.\d+)\s*±\s*0\.\d+\s+(0\.\d+)\s*±\s*0\.\d+\s*$/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      if (isRefRow(rawName)) continue;
      const [eAcc, eF1, mAcc, mF1, hAcc, hF1] = m.slice(2, 8).map(Number);
      const meanF1 = round((eF1 + mF1 + hF1) / 3, 4);
      rows.push({
        model: guardSnapshot(rawName),
        score: meanF1,
        metrics: {
          easyF1: eF1,
          mediumF1: mF1,
          hardF1: hF1,
          easyAcc: eAcc,
          mediumAcc: mAcc,
          hardAcc: hAcc,
        },
      });
    }
    if (rows.length !== 10) throw new Error(`orgaccess: expected 10 rows from Table 4, got ${rows.length}`);
    return rows;
  },
};

export default board;
