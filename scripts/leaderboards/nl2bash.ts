// NL2Bash tests whether models translate English descriptions into Bash commands.
// Table 9 reports manual translation accuracy on the full test set for ST-CopyNet and Tellina.
// Top-1 full command accuracy (Acc1F) is the headline score, scaled from 0 to 1 into percent.
// Top-3 full command accuracy (Acc3F) and template accuracies (Acc1T, Acc3T) stay in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/L18-1491.pdf';

const board: Leaderboard = {
  benchmark: 'nl2bash',
  static: 'paper',
  url: 'https://aclanthology.org/L18-1491/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/L18-1491/.',
  stats: {
    acc3F: { name: 'Top-3 full command accuracy', unit: '%', better: 'higher' },
    acc1T: { name: 'Top-1 command template accuracy', unit: '%', better: 'higher' },
    acc3T: { name: 'Top-3 command template accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 9: Translation accuracies')[0]?.split('\f').at(-1);
    if (!section || !/Model\s+Acc1F\s+Acc3F\s+Acc1T\s+Acc3T/.test(section)) {
      throw new Error('Missing Table 9 in NL2Bash paper');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of section.split('\n')) {
      const m = line.match(/^\s*(ST-CopyNet|Tellina)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s*$/);
      if (!m) continue;
      const pct = (v: string) => Number((Number(v) * 100).toFixed(2));
      rows.push({
        model: m[1],
        score: pct(m[2]),
        metrics: { acc3F: pct(m[3]), acc1T: pct(m[4]), acc3T: pct(m[5]) },
      });
    }
    return checked(rows, 2);
  },
};

export default board;
