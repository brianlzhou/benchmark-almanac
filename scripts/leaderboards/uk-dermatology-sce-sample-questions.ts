// Passby et al., doi:10.1093/ced/llad197, abstract, 84-question sample exam and both overall scores.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn } from '../lib/boards/doi-source-table.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const feed = 'https://api.crossref.org/works/10.1093/ced/llad197';

export default {
  benchmark: 'uk-dermatology-sce-sample-questions',
  url: 'https://doi.org/10.1093/ced/llad197',
  feed,
  host: 'Passby and colleagues',
  static: 'paper',
  terms: 'The authors report both results in the abstract distributed by Oxford University Press through Crossref.',
  headline: 'Passby and colleagues report accuracy on 84 sample questions from the UK Dermatology Specialty Certificate Examination.',
  stats: {
    questions: { name: 'Sample questions', unit: 'count' },
  },
  async fetch() {
    const { message } = JSON.parse(await fetchText(feed));
    const abstract = text(message.abstract);
    const result = abstract.match(/ChatGPT-3\.5 achieved an overall score of ([\d.]+)%, and ChatGPT-4 scored ([\d.]+)%/);
    if (message.DOI !== '10.1093/ced/llad197' || !abstract.includes('84 multiple-choice sample questions') || !result) {
      throw new Error('UK dermatology SCE abstract changed');
    }
    return checked(['ChatGPT-3.5', 'ChatGPT-4'].map((name, i) => ({
      model: name + ' (snapshot unspecified)', setting: '84-question sample exam', score: numberIn(result[i + 1]),
      metrics: { questions: 84 },
    })), 2);
  },
} satisfies Leaderboard;
