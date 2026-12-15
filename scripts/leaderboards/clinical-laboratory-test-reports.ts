// The MedGemma 1.5 card identifies the public Mendeley V2 data by DOI.
// The adjacent starred EHR rows and the MedGemma 2 table describe other datasets.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const page = 'https://developers.google.com/health-ai-developer-foundations/medgemma/model-card-v1.5';
const dataset = 'Mendeley Clinical Laboratory Test Reports (PNG image to JSON)';
function percent(cell: string) {
  if (!/^\d+(?:\.\d+)?$/.test(cell) || Number(cell) > 100) throw new Error('Invalid Mendeley F1');
  return Number(cell);
}

const board: Leaderboard = {
  benchmark: 'clinical-laboratory-test-reports',
  url: page + '#document_understanding_evaluations',
  feed: page,
  host: 'Google',
  static: 'paper',
  terms: 'Google publishes the MedGemma 1.5 model card on its public Health AI Developer Foundations site.',
  headline: 'Macro F1 for extracting JSON from images of Mendeley clinical laboratory reports, version 2.',
  stats: { microF1: { name: 'Micro F1', unit: '%', better: 'higher' } },
  async fetch() {
    const html = await fetchText(page);
    if (!html.includes('10.17632/bygfmk4rx9.2')) throw new Error('Missing Mendeley V2 citation');
    const matches = tables(html).map(t => t.map(row => row.map(c => c.text)))
      .filter(t => t.some(r => r[0] === dataset));
    if (matches.length !== 1) throw new Error('Missing or ambiguous Mendeley table');
    const table = matches[0];
    const i = table.findIndex(r => r[0] === dataset);
    const [head, macro, micro] = [table[0], table[i], table[i + 1]];
    const models = head.slice(2);
    if (head[0] !== 'Task / Dataset' || head[1] !== 'Metric' || models.length < 4 ||
        new Set(models).size !== models.length || models.some(m => !m) ||
        macro[1] !== 'Macro F1' || micro?.[0] !== '' || micro[1] !== 'Micro F1' ||
        macro.length !== head.length || micro.length !== head.length) throw new Error('Changed Mendeley columns');
    return models.map((model, j) => ({
      model, setting: 'PNG image to JSON', score: percent(macro[j + 2]),
      metrics: { microF1: percent(micro[j + 2]) },
    }));
  },
};
export default board;
