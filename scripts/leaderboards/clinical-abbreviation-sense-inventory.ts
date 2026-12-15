// The UMN dataset in JAMIA Table 2 contains 75 abbreviations. The adjacent NLI task uses accuracy.
import type { Leaderboard } from './types.ts';
import { gatorPaper, gatorTable, gatorTerms } from '../lib/boards/pub-gatortron.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fraction } from '../lib/boards/pub-clinical-tables.ts';

const pct = (s: string) => Math.round(fraction(s) * 1e4) / 100;
const board: Leaderboard = {
  benchmark: 'clinical-abbreviation-sense-inventory', static: 'paper', url: gatorPaper + '#ocae078-T2', feed: gatorPaper,
  terms: gatorTerms,
  headline: 'JAMIA Table 2 reports strict F1 for clinical abbreviation disambiguation on the UMN benchmark, expressed here as a percentage.',
  stats: {
    precision: { name: 'Strict precision', unit: '%', better: 'higher' },
    recall: { name: 'Strict recall', unit: '%', better: 'higher' },
  },
  async fetch() {
    const table = await gatorTable('umn');
    // Cevik et al. Table 6 and preprocessing remove rare senses, leaving 72 abbreviations.
    // The four historical baseline rows reproduce this reduced evaluation.
    const runs = table.filter(r => r[0].startsWith('GatorTronGPT-'));
    return checked(runs.map(([name, precision, recall, f1]) => {
      const size = /^GatorTronGPT-(5|20)B$/.exec(name);
      if (!size) throw new Error('Unexpected GatorTronGPT size');
      return { model: name, score: pct(f1),
        setting: 'Soft prompting, frozen model', params: Number(size[1]),
        metrics: { precision: pct(precision), recall: pct(recall) } };
    }), 2);
  },
};
export default board;
