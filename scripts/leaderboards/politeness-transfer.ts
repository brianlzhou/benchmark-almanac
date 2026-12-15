// Politeness Transfer tests rewriting impolite sentences into polite form while preserving meaning.
// Table 1 reports Politeness transfer classifier accuracy, self-BLEU, METEOR, and ROUGE for three named baselines.
// The unnamed OURS row is omitted. Accuracy is the first column in Table 1 and serves as the headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2020.acl-main.169.pdf';

const board: Leaderboard = {
  benchmark: 'politeness-transfer',
  static: 'paper',
  url: 'https://aclanthology.org/2020.acl-main.169/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2020.acl-main.169/.',
  headline: 'The paper reports no overall score, so this is the classifier accuracy column from Table 1.',
  stats: {
    bl_s: { name: 'Self-BLEU', unit: 'score', better: 'higher' },
    meteor: { name: 'METEOR', unit: 'score', better: 'higher' },
    rouge: { name: 'ROUGE', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 1: Results on the Politeness')[0]?.split('\f').at(-1);
    if (!section || !section.includes('Politeness') || !/Acc\s+BL-s\s+MET\s+ROU/.test(section)) {
      throw new Error('Missing Table 1 in Politeness Transfer paper');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of section.split('\n')) {
      const m = line.match(/^\s*(CAE|BST|DRG)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+\d/);
      if (!m) continue;
      rows.push({
        model: m[1],
        score: Number(m[2]),
        metrics: {
          bl_s: Number(m[3]),
          meteor: Number(m[4]),
          rouge: Number(m[5]),
        },
      });
    }
    return checked(rows, 3);
  },
};

export default board;
