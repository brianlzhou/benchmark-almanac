// SMM4H-HeaRD 2025 overview, PDF p. 5, Table 3, all Task 3 rows. The page before specifies the BERTweet-Large baseline.
// Mason NLP-GRP system description, PDF pp. 1–2, Model Fine-tuning and Table 3 confirm the submitted model and test scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://workshop-proceedings.icwsm.org/pdf/2025_55.pdf";
const teamPaper = "https://workshop-proceedings.icwsm.org/pdf/2025_62.pdf";

const board: Leaderboard = {
  benchmark: "smm4h-2025-dementia-family-caregivers",
  url: feed,
  feed,
  static: 'paper',
  terms: "The workshop publishes its overview and system papers for public reading. Only attributed scores and system descriptions are extracted.",
  headline: "F1 for posts that report a family member with dementia, on the 1,769-post SMM4H 2025 Task 3 test set.",
  stats: {
    precision: { name: "Precision", unit: "score", better: "higher" },
    recall: { name: "Recall", unit: "score", better: "higher" },
  },
  harnesses: "system",
  async fetch(): Promise<LeaderboardRow[]> {
    const [pdf, mason] = await Promise.all([pdfText(feed), pdfText(teamPaper)]);
    const table = pdf.match(/Team\s+F1\s+P\s+R\s+System Summary\s+(BOUN[^\f]*?)Table 3: System summaries and F1/)?.[1];
    if (!table || !pdf.includes('detection of dementia family caregivers') || !pdf.includes('1,769 tweets') ||
        !mason.includes('Llama-3.1-8B-Instruct') || !mason.includes('fine-tuned') ||
        !/Our Submission\s+0\.954\s+0\.946\s+0\.962/.test(mason)) throw Error('Missing official dementia Task 3 table');
    const rows: LeaderboardRow[] = [];
    for (const line of table.trim().split('\n')) {
      const match = line.trim().match(/^(.+?)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(.+)$/);
      if (!match) throw Error('Invalid SMM4H team row');
      const [,team,f1,p,r,description] = match;
      const [base, ...options] = description.split(', ');
      const row: LeaderboardRow = { model: base, score: Number(f1), metrics: { precision: Number(p), recall: Number(r) } };
      if (team !== 'Baseline') row.submitter = team;
      if (team === 'NoviceTrio' && description.endsWith('ensemble')) {
        row.models = [base, ...options.slice(0,2)];
        row.setting = 'Majority vote with few-shot Llama-3.1-8B';
      } else if (team === 'Mason NLP-GRP' && base === 'Llama-3.1-8B' && row.score === 0.954) {
        row.model = 'Llama-3.1-8B-Instruct';
        row.setting = 'LoRA fine-tuning, zero-shot prompting';
        row.link = teamPaper;
      } else if (team === 'Baseline') {
        row.setting = 'Fine-tuned baseline';
      } else if (options.length) {
        row.setting = options.join(', ');
      }
      // The two teams that both call their models BERTweet submitted different systems.
      if (team !== 'Baseline') row.harness = team;
      rows.push(row);
    }
    if (rows.length !== 8 || !rows.some(r => r.models?.length === 3) || !rows.some(r => r.link === teamPaper)) {
      throw Error('Incomplete Task 3 system list');
    }
    return checkedRows(rows, 8, 'SMM4H 2025 Task 3');
  },
};
export default board;
