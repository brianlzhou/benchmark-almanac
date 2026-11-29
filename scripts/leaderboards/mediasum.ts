// MediaSum evaluates multi-speaker dialogue summarization over 463,596 NPR and CNN interview
// transcripts. Table 3 of the NAACL 2021 paper reports test-set ROUGE-1 (headline), ROUGE-2 and
// ROUGE-L F1 scores for four baselines.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2021.naacl-main.474.pdf';

const board: Leaderboard = {
  benchmark: 'mediasum',
  static: 'paper',
  url: 'https://aclanthology.org/2021.naacl-main.474/',
  feed,
  terms: 'The ACL Anthology publishes the NAACL 2021 paper at https://aclanthology.org/2021.naacl-main.474/.',
  notModels: /^LEAD-3$/i,
  stats: {
    rouge2: { name: 'ROUGE-2', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 3: ROUGE-1, ROUGE-2 and ROUGE-L F1'));
    if (!page) throw new Error('Missing MediaSum Table 3');
    const block = page.split('Table 2:')[1]?.split('Table 3:')[0];
    if (!block) throw new Error('Missing MediaSum Table 3 slice');
    const specs: [string, RegExp][] = [
      ['LEAD-3', /^\s*LEAD-3\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/m],
      ['PTGen', /^\s*PTGen\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/m],
      ['UniLM-base', /^\s*UniLM\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/m],
      ['BART-large', /^\s*BART\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/m],
    ];
    const rows: LeaderboardRow[] = [];
    for (const [model, re] of specs) {
      const m = block.match(re);
      if (!m) throw new Error('Missing MediaSum Table 3 row for ' + model);
      rows.push({
        model,
        score: Number(m[1]),
        metrics: {
          rouge2: Number(m[2]),
          rougeL: Number(m[3]),
        },
      });
    }
    return checked(rows, 4);
  },
};

export default board;
