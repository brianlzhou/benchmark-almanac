// SciCite evaluates citation intent classification across 11,020 scientific citations from
// computer science and biomedical papers (Background, Method, Result Comparison). Table 4 of the
// NAACL 2019 paper reports Macro F1 across seven baseline and multitask scaffold models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/N19-1361.pdf';

const board: Leaderboard = {
  benchmark: 'scicite',
  static: 'paper',
  url: 'https://aclanthology.org/N19-1361/',
  feed,
  terms: 'The ACL Anthology publishes the NAACL 2019 paper at https://aclanthology.org/N19-1361/.',
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 4: Results on the SciCite dataset'));
    if (!page) throw new Error('Missing SciCite Table 4');
    const block = page.split('Table 4:')[0];
    const specs: [string, RegExp][] = [
      ['BiLSTM-Attn', /\bBiLSTM-Attn\s+(\d+\.\d+)/],
      ['BiLSTM-Attn w/ ELMo', /\bBiLSTM-Attn w\/ ELMo\s+(\d+\.\d+)/],
      ['Jurgens et al. (2018)', /Previous SOTA \(Jurgens et al\., 2018\)\s+(\d+\.\d+)/],
      ['BiLSTM-Attn + section title scaffold', /BiLSTM-Attn \+ section title scaffold\s+(\d+\.\d+)/],
      ['BiLSTM-Attn + citation worthiness scaffold', /BiLSTM-Attn \+ citation worthiness scaffold\s+(\d+\.\d+)/],
      ['BiLSTM-Attn + both scaffolds', /BiLSTM-Attn \+ both scaffolds\s+(\d+\.\d+)/],
      ['BiLSTM-Attn w/ ELMo + both scaffolds', /BiLSTM-Attn w\/ ELMo \+ both scaffolds\s+(\d+\.\d+)/],
    ];
    const rows: LeaderboardRow[] = [];
    for (const [model, re] of specs) {
      const m = block.match(re);
      if (!m) throw new Error('Missing SciCite Table 4 row for ' + model);
      rows.push({ model, score: Number(m[1]) });
    }
    return checked(rows, 7);
  },
};

export default board;
