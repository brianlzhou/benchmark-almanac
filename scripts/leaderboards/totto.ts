// ToTTo evaluates controlled table-to-text generation over 120K Wikipedia tables with highlighted
// cells. Table 8 of the EMNLP 2020 paper reports multi-reference test-set Overall BLEU (headline)
// and PARENT, along with Overlap and Nonoverlap subset scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2020.emnlp-main.89.pdf';

const board: Leaderboard = {
  benchmark: 'totto',
  static: 'paper',
  url: 'https://aclanthology.org/2020.emnlp-main.89/',
  feed,
  terms: 'The ACL Anthology publishes the EMNLP 2020 paper at https://aclanthology.org/2020.emnlp-main.89/.',
  parts: {
    overlapBleu: { name: 'Overlap subset BLEU', unit: 'score' },
    nonoverlapBleu: { name: 'Nonoverlap subset BLEU', unit: 'score' },
  },
  stats: {
    parent: { name: 'Overall PARENT', unit: 'score', better: 'higher' },
    overlapParent: { name: 'Overlap PARENT', unit: 'score', better: 'higher' },
    nonoverlapParent: { name: 'Nonoverlap PARENT', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 8: Performance compared to multiple references'));
    if (!page) throw new Error('Missing ToTTo Table 8');
    const block = page.split('Table 8:')[0];
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.trim().match(/^(.+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
      if (!m) continue;
      rows.push({
        model: m[1].replace(/\s+/g, ' ').trim(),
        score: Number(m[2]),
        metrics: {
          parent: Number(m[3]),
          overlapBleu: Number(m[4]),
          overlapParent: Number(m[5]),
          nonoverlapBleu: Number(m[6]),
          nonoverlapParent: Number(m[7]),
        },
      });
    }
    return checked(rows, 4);
  },
};

export default board;
