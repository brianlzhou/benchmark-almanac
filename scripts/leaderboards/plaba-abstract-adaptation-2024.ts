// Ling et al., MaLEI at TREC 2024. Table 4 is the test set's automatic
// evaluation. Table 3 uses training abstracts and Table 6 uses human ratings.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { guardW4Snapshot } from '../lib/boards/lb-w4-hf-util.ts';

const feed = 'https://trec.nist.gov/pubs/trec33/papers/UM.plaba.pdf';
const board: Leaderboard = {
  benchmark: 'plaba-abstract-adaptation-2024', static: 'paper', feed, url: feed + '#page=7',
  terms: 'NIST hosts the MaLEI system report in the TREC 2024 proceedings. Publication terms apply.',
  headline: 'MaLEI reports automatic, reference-free LENS-SALSA scores for the 2024 complete abstract adaptation test set in Table 4.',
  stats: { margin: { name: '95% confidence interval half-width', unit: 'score' } },
  async fetch() {
    const pages = (await pdfText(feed)).split('\f');
    if (!pages[0]?.includes('PLABA Track of TREC 2024') ||
        !pages[0].includes('GPT-4o for Complete Abstract Adaptation') ||
        !pages[5]?.includes('Llama-3.1-70B-Instruct') ||
        !pages[5].includes('with one-shot prompt only.')) throw new Error('Changed MaLEI 2024 models or task');

    // Poppler lays out both columns on the same lines. Anchor the right column
    // on its standalone Model SALSA header, after the wider training table.
    const lines = pages[6]?.split('\n') ?? [];
    const header = lines.findIndex(line => / {2,}Model +SALSA *$/.test(line));
    const split = lines[header]?.lastIndexOf('Model') ?? -1;
    if (split < 45 || !lines.slice(0, header).some(l => l.includes('Table 3: System performance on the full train-'))) {
      throw new Error('Missing MaLEI test results column');
    }
    const methods = lines.map(l => l.slice(0, split - 2).trim()).join(' ').replace(/\s+/g, ' ');
    const test = lines.slice(header).map(l => l.slice(split - 2).trim()).join(' ').replace(/\s+/g, ' ');
    const [body, caption] = test.split('Table 4: ');
    if (!caption?.startsWith('System performance on the test set under the SALSA (95% confidence interval). ' +
        'The test set is provided by PLABA-2024, and is different from the training set. Automatic Evaluation') ||
        !methods.includes('the authors developed LENS- SALSA, which we refer to simply as SALSA') ||
        !methods.includes('output of test cases') || !methods.includes('self-adjust the prompt')) {
      throw new Error('Changed PLABA 2024 test metric or prompting procedure');
    }
    const cells = /^Model SALSA Llama 3\.1 (\d+\.\d{2}) ± (\d+\.\d{2}) instruct-70B GPT-4o (\d+\.\d{2}) ± (\d+\.\d{2}) $/.exec(body);
    if (!cells) throw new Error('Changed MaLEI Table 4 rows or confidence intervals');
    const rows: LeaderboardRow[] = ['Llama-3.1-70B-Instruct', guardW4Snapshot('GPT-4o')].map((model, i) => {
      const value = Math.round(Number(cells[1 + 2 * i]) * 100);
      const radius = Math.round(Number(cells[2 + 2 * i]) * 100);
      if (radius <= 0 || value < radius || value + radius > 10000) throw new Error('Unexpected SALSA interval');
      return {
        model, submitter: 'MaLEI', setting: 'LENS-SALSA, one-shot prompts adjusted from test outputs, rule-based postprocessing',
        score: value / 100, low: (value - radius) / 100, high: (value + radius) / 100,
        metrics: { margin: radius / 100 },
      };
    });
    return checked(rows, 2);
  },
};
export default board;
