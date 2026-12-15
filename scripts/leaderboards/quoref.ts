// Quoref tests extractive reading comprehension requiring coreference resolution over Wikipedia paragraphs.
// Table 3 reports Dev and Test Exact Match (EM) and F1 for four reading comprehension baselines and two passage-only baselines.
// Test Exact Match is the headline score, with Test F1, Dev EM, and Dev F1 kept in stats. Human performance is omitted.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/D19-1606.pdf';

const board: Leaderboard = {
  benchmark: 'quoref',
  static: 'paper',
  url: 'https://aclanthology.org/D19-1606/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/D19-1606/.',
  stats: {
    test_f1: { name: 'Test F1', unit: '%', better: 'higher' },
    dev_em: { name: 'Dev Exact Match', unit: '%', better: 'higher' },
    dev_f1: { name: 'Dev F1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 3: Performance of various baselines')[0]?.split('\f').at(-1);
    if (!section || !section.includes('Reading Comprehension') || !section.includes('XLNet QA')) {
      throw new Error('Missing Table 3 in Quoref paper');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of section.split('\n')) {
      const m = line.match(/(passage-only BERT QA|passage-only XLNet QA|QANet\+BERT|QANet|BERT QA|XLNet QA)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = m[1];
      const passageOnly = raw.startsWith('passage-only ');
      const model = passageOnly ? raw.replace(/^passage-only /, '') : raw;
      rows.push({
        model,
        ...(passageOnly ? { setting: 'Passage-only' } : {}),
        score: Number(m[4]),
        metrics: {
          test_f1: Number(m[5]),
          dev_em: Number(m[2]),
          dev_f1: Number(m[3]),
        },
      });
    }
    return checked(rows, 6);
  },
};

export default board;
