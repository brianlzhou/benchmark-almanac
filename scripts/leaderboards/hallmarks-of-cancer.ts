// Hallmarks of Cancer tests hierarchical multi-label classification of PubMed abstracts.
// The headline is the paper's average test F-score across ten hallmark labels (Table 4), with test AUC from Table 5.
// This importer reads Tables 4 and 5 of Baker et al. (BioTxtM 2016) from the ACL Anthology PDF.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://aclanthology.org/W16-5101.pdf';
const board: Leaderboard = {
  benchmark: 'hallmarks-of-cancer',
  url: 'https://aclanthology.org/W16-5101/',
  feed: FEED,
  static: 'paper',
  terms: 'The ACL Anthology publishes the workshop proceedings under CC BY 4.0. https://aclanthology.org/W16-5101/',
  stats: {
    auc: { name: 'Test AUC', unit: 'score', better: 'higher', note: 'Average test AUC across the ten cancer hallmarks in Table 5.' },
  },
  async fetch() {
    const t = await pdfText(FEED);
    const fBlock = t.split('Table 4: Comparison of test results using F-score')[0];
    const aucBlock = t.split('Table 5: Comparison of test results using AUC')[0]?.split('Table 4: Comparison of test results using F-score')[1];
    const fMatch = [...(fBlock ?? '').matchAll(/Average\s+(\d+\.\d+)%?\s+(\d+\.\d+)%?\s+(\d+\.\d+)%?\s+(\d+\.\d+)%?/g)].at(-1);
    const aucMatch = [...(aucBlock ?? '').matchAll(/Average\s+(\d+\.\d+)%?\s+(\d+\.\d+)%?\s+(\d+\.\d+)%?\s+(\d+\.\d+)%?/g)].at(-1);
    if (!fMatch || !aucMatch) throw new Error('Hallmarks Tables 4 and 5 average rows missing');
    const names = ['SVM BoW', 'SVM Rich', 'CNN Base', 'CNN Tuned'];
    const rows: LeaderboardRow[] = names.map((model, i) => ({
      model,
      score: Number(fMatch[i + 1]) / 100,
      metrics: { auc: Number(aucMatch[i + 1]) / 100 },
    }));
    return checked(rows, 4);
  },
};
export default board;
