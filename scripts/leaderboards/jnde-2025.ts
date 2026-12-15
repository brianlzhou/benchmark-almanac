// JNDE 2025 has 350 questions. The abstract reports three complete examination results.
// The 33 persistent failures come from JNDE 2024 and do not enter the denominator.
import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID%3A41946430%20AND%20SRC%3AMED&format=json&resultType=core';
const board: Leaderboard = {
  benchmark: 'jnde-2025', static: 'paper', url: 'https://pubmed.ncbi.nlm.nih.gov/41946430/', feed,
  terms: 'Europe PMC supplies the indexed abstract of the Journal of Dentistry study. Publisher rights apply.',
  headline: 'The study reports zero-shot accuracy across 202 text and 148 visual questions from the 2025 exam.',
  stats: { correct: { name: 'Correct answers', unit: 'count', better: 'higher' } },
  async fetch() {
    const data = await fetchJson<{ resultList: { result: { id: string, abstractText: string }[] } }>(feed);
    const abstract = data.resultList.result.find(r => r.id === '41946430')?.abstractText;
    if (!abstract?.includes('350 publicly released JNDE-2025 questions') || !abstract.includes('zero-shot protocol') ||
        !abstract.includes('in January 2026') || !abstract.includes('202 text-only; 148 visually-based')) {
      throw new Error('Missing JNDE-2025 study design');
    }
    const results = abstract.split('<h4>Results</h4>')[1]?.split('Twenty-one questions')[0];
    const matches = [...(results ?? '').matchAll(/(Gemini 3|GPT-5\.2T|Claude 4\.5)(?: achieved the highest overall accuracy)? \((\d+\.\d+) %, (\d+)\/350\)/g)];
    return checked(matches.map(([, label, pct, count]) => {
      const score = Number(pct), correct = Number(count);
      if ((correct * 100 / 350).toFixed(1) !== pct) throw new Error('JNDE score and count disagree');
      return {
        model: label + ' (version unspecified)', setting: 'Zero-shot, January 2026', score, metrics: { correct },
      };
    }), 3);
  },
};
export default board;
