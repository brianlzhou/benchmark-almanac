// STAIR Captions tests Japanese image caption generation on MS COCO photographs.
// Table 2 compares two baseline captioning systems across BLEU-1 through BLEU-4, ROUGE_L, and CIDEr.
// BLEU-1 is the first column in Table 2 and serves as the headline score, with the remaining metrics kept in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/P17-2066.pdf';

const board: Leaderboard = {
  benchmark: 'stair-captions',
  static: 'paper',
  url: 'https://aclanthology.org/P17-2066/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/P17-2066/.',
  headline: 'The paper reports no overall score, so this is the BLEU-1 column, the first column in Table 2.',
  stats: {
    bleu2: { name: 'BLEU-2', unit: 'score', better: 'higher' },
    bleu3: { name: 'BLEU-3', unit: 'score', better: 'higher' },
    bleu4: { name: 'BLEU-4', unit: 'score', better: 'higher' },
    rouge_l: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    cider: { name: 'CIDEr', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 2: Experimental results of Japanese caption generation')[1]?.split('Table 3:')[0];
    if (!section || !section.includes('BLEU-1') || !section.includes('Ja-generator')) {
      throw new Error('Missing Table 2 in STAIR Captions paper');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of section.split('\n')) {
      const m = line.match(/^\s*(En-generator\s*→\s*MT|Ja-generator)\s+((?:\d+\.\d+\s+){5}\d+\.\d+)\s*$/);
      if (!m) continue;
      const model = m[1].includes('MT') ? 'En-generator to MT' : 'Ja-generator';
      const [bleu1, bleu2, bleu3, bleu4, rouge_l, cider] = m[2].trim().split(/\s+/).map(Number);
      rows.push({
        model,
        score: bleu1,
        metrics: { bleu2, bleu3, bleu4, rouge_l, cider },
      });
    }
    return checked(rows, 2);
  },
};

export default board;
