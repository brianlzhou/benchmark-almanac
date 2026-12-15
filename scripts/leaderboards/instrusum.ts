import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2024.findings-naacl.280.pdf';

const board: Leaderboard = {
  benchmark: 'instrusum',
  static: 'paper',
  url: 'https://aclanthology.org/2024.findings-naacl.280/',
  feed: FEED,
  terms: 'Table 4 from the InstruSum Findings of NAACL 2024 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Human-evaluated overall summary quality score (1 to 5 scale) on instruction-controllable summarization from Table 4, with missing information, irrelevant information, and factual consistency in stats.',
  stats: {
    missingInfo: { name: 'Missing Information Quality (1 to 5)', unit: 'score' },
    irrelevantInfo: { name: 'Irrelevant Information Quality (1 to 5)', unit: 'score' },
    factualRatio: { name: 'Factual Consistency Ratio', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /System\s+Overall\s+Missing\s+Irrelevant\s+Factual/, /Table 4:\s*I\s*NSTRU\s*S\s*UM/, 2000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/\b(text-davinci-002|text-davinci-003|gpt-3\.5-turbo-0301|gpt-4-0314)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      rows.push({
        model: guardSnapshot(m[1]),
        score: Number(m[2]),
        metrics: {
          missingInfo: Number(m[3]),
          irrelevantInfo: Number(m[4]),
          factualRatio: Number(m[5]),
        },
      });
    }
    if (rows.length < 4) throw new Error('InstruSum Table 4 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
