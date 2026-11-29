// SAMSum evaluates abstractive summarization of everyday messenger conversations (16K dialogues).
// Table 5 of the NewSum 2019 workshop paper reports test-set ROUGE-1 (headline), ROUGE-2 and
// ROUGE-L across 25 model, training-corpus and separator configurations.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/D19-5409.pdf';

const board: Leaderboard = {
  benchmark: 'samsum',
  static: 'paper',
  url: 'https://aclanthology.org/D19-5409/',
  feed,
  terms: 'The ACL Anthology publishes the NewSum 2019 paper at https://aclanthology.org/D19-5409/.',
  notModels: /^LONGEST-3 baseline$/i,
  stats: {
    rouge2: { name: 'ROUGE-2', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 5: Model evaluation on the dialogues corpus test set'));
    if (!page) throw new Error('Missing SAMSum Table 5');
    const block = page.split('Table 5:')[0];
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.trim().match(/^(.+?)\s+(n\/a|news \+ dialogues|dialogues)\s+(n\/a|yes|no)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
      if (!m) continue;
      const model = m[1].replace(/\s+/g, ' ').trim();
      const setting = m[2] === 'n/a' ? undefined : `${m[2]}, separator ${m[3]}`;
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: Number(m[4]),
        metrics: {
          rouge2: Number(m[5]),
          rougeL: Number(m[6]),
        },
      });
    }
    return checked(rows, 20);
  },
};

export default board;
