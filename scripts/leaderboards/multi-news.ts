// Multi-News evaluates multi-document abstractive news summarization across 56,216 article-summary
// clusters from Newser. Table 6 of the ACL 2019 paper reports test-set ROUGE-1 (headline),
// ROUGE-2 and ROUGE-SU across extractive and neural baselines.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/P19-1102.pdf';

const board: Leaderboard = {
  benchmark: 'multi-news',
  static: 'paper',
  url: 'https://aclanthology.org/P19-1102/',
  feed,
  terms: 'The ACL Anthology publishes the ACL 2019 paper at https://aclanthology.org/P19-1102/.',
  notModels: /^First-[123]$/i,
  stats: {
    rouge2: { name: 'ROUGE-2', unit: 'score', better: 'higher' },
    rougeSu: { name: 'ROUGE-SU', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 6: ROUGE scores for models trained and tested'));
    if (!page) throw new Error('Missing Multi-News Table 6');
    const block = page.split('Table 5:')[1]?.split('Table 6:')[0];
    if (!block) throw new Error('Missing Multi-News Table 6 slice');
    const names = [
      'First-1', 'First-2', 'First-3', 'LexRank', 'TextRank', 'MMR',
      'PG-Original', 'PG-MMR', 'PG-BRNN', 'CopyTransformer', 'Hi-MAP',
    ];
    const rows: LeaderboardRow[] = [];
    for (const name of names) {
      const re = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s*\\([^)]*\\))?\\s+(\\d+\\.\\d+)\\s+(\\d+\\.\\d+)\\s+(\\d+\\.\\d+)`);
      const m = block.match(re);
      if (!m) throw new Error('Missing Multi-News row for ' + name);
      rows.push({
        model: name,
        score: Number(m[1]),
        metrics: {
          rouge2: Number(m[2]),
          rougeSu: Number(m[3]),
        },
      });
    }
    return checked(rows, 11);
  },
};

export default board;
