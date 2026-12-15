// ICAART 2021, p. 520, section 4.2, Table 4 (judgment corpus), F1-Measure, fivefold cross-validation.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://www.scitepress.org/Papers/2021/101873/101873.pdf";

const board: Leaderboard = {
  benchmark: "german-argument-mining",
  url: feed,
  feed,
  static: 'paper',
  terms: "SCITEPRESS publishes the ICAART 2021 paper by Urchs et al. Only the attributed numerical results in Table 4 are extracted.",
  headline: "F1 for sentence classification in the 200 annotated judgments, using fivefold cross-validation on the original corpus. All four measures use a 0 to 1 scale.",
  stats: {
    precision: { name: "Precision", unit: "score", better: "higher" },
    recall: { name: "Recall", unit: "score", better: "higher" },
    accuracy: { name: "Accuracy", unit: "score", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const full = await pdfText(feed);
    const table = full.match(/Table 4: Results of training a Logistic Regression([\s\S]*?)5\s+DISCUSSION/)?.[1];
    if (!table || !/F1-\s+Accur-/.test(table) || !/five fold cross-/.test(full)) throw Error('German judgment table changed');
    // The left column contains a JSON example. The right column breaks most classifier names onto the next line.
    const lines = table.split('\n');
    const rows: LeaderboardRow[] = [];
    for (const [i, line] of lines.entries()) {
      const m = line.match(/\b(Unigrams|tf-idf)\/\s*(LR|SVC)?\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s*$/);
      if (!m) continue;
      const classifier = m[2] || lines[i + 1]?.match(/\s+(LR|SVC|decision)\s*$/)?.[1];
      if (classifier === 'decision') continue;
      if (!classifier) throw Error('Missing judgment classifier');
      const [precision,recall,score,accuracy] = m.slice(3).map(Number);
      rows.push({ model: classifier === 'LR' ? 'Logistic regression' : 'Support vector classification',
        setting: m[1] + ', fivefold cross-validation', score, metrics: {precision,recall,accuracy} });
    }
    if (rows.length !== 4) throw Error('Missing classifier or feature combination');
    return checkedRows(rows, 4, 'German Argument Mining');
  },
};
export default board;
