import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1278.pdf';

const MODEL_MAP: Record<string, string> = {
  'Kimi k2.5': 'Kimi K2.5',
  'GPT-OSS': 'gpt-oss-120b',
  'Typhoon v2.5': 'typhoon-v2.5-30b-a3b-instruct',
};

const board: Leaderboard = {
  benchmark: 'thaipalibench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1278/',
  feed: FEED,
  terms: 'Tables 2 and 5 from the ThaiPaliBench Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall accuracy across all 4,000 Thai-script Pali examination instances spanning nine Parian Tham proficiency levels.',
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Model\s+Type\s+Model Category\s+Accuracy \(%\)\s+Tier/,
      /Table 2:\s*Overall benchmark performance/,
      4000,
    );

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}(?:Open-Weights|Commercial)\s+(?:Standard|Reasoning)\s+(\d+(?:\.\d+)?)\s+\d+\s*$/,
      );
      if (!m) continue;
      const rawModel = cleanCell(m[1]);
      if (!rawModel || isRefRow(rawModel)) continue;
      const model = MODEL_MAP[rawModel] ?? guardSnapshot(rawModel);
      rows.push({
        model,
        score: Number(m[2]),
      });
    }
    return rows;
  },
};

export default board;
