// DialogSum evaluates real-life scenario dialogue summarization across 13,460 spoken-style
// conversations with multi-reference test summaries. Table 5 of the Findings of ACL 2021 paper
// reports multi-reference test ROUGE-1 (headline), ROUGE-2 and ROUGE-L scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2021.findings-acl.449.pdf';

const board: Leaderboard = {
  benchmark: 'dialogsum',
  static: 'paper',
  url: 'https://aclanthology.org/2021.findings-acl.449/',
  feed,
  terms: 'The ACL Anthology publishes the Findings of ACL 2021 paper at https://aclanthology.org/2021.findings-acl.449/.',
  stats: {
    rouge2: { name: 'ROUGE-2', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 5: Results of abstractive models'));
    if (!page) throw new Error('Missing DialogSum Table 5');
    const block = page.split('Table 5:')[0];
    const specs: [string, RegExp][] = [
      ['Transformer', /Transformer\s+(?:\d+\.\d+\s+){9}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['UniLMv2-base', /U\s*NI\s*LM\s*V\s*2\s*BASE\s+(?:\d+\.\d+\s+){9}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['BART-large', /BART\s*LARGE\s+(?:\d+\.\d+\s+){9}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
    ];
    const rows: LeaderboardRow[] = [];
    for (const [model, re] of specs) {
      const m = block.match(re);
      if (!m) throw new Error('Missing DialogSum Table 5 row for ' + model);
      rows.push({
        model,
        score: Number(m[1]),
        metrics: {
          rouge2: Number(m[2]),
          rougeL: Number(m[3]),
        },
      });
    }
    return checked(rows, 3);
  },
};

export default board;
