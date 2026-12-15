// Projecte AINA publishes the same five baselines in both RoBERTa cards.
// The Longformer card adds a sixth system. Only the VilaQuAD F1/EM column applies.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const modelCard = 'https://huggingface.co/projecte-aina/longformer-base-4096-ca-v2';
const board: Leaderboard = {
  benchmark: 'vilaquad',
  url: modelCard + '#club-benchmark',
  feed: modelCard + '/raw/main/README.md',
  terms: 'Projecte AINA publishes the fine-tuning comparison in its public Apache-2.0 Longformer model card.',
  headline: 'Token F1 (%) on VilaQuAD after fine-tuning for question answering in Catalan. Exact match is reported separately.',
  stats: { em: { name: 'Exact match', unit: '%', better: 'higher' } },
  async fetch() {
    const card = await fetchText(this.feed);
    const sections = card.split(/^### CLUB benchmark\s*$/m);
    if (sections.length !== 2 || !sections[1].includes('https://huggingface.co/datasets/projecte-aina/vilaquad') ||
        !sections[1].includes('After fine-tuning the model on the downstream tasks')) {
      throw new Error('Changed VilaQuAD evaluation protocol');
    }
    const header = 'VilaQuAD (F1/EM)';
    const tables = markdownTables(sections[1].split(/^## /m)[0]).filter(t => t[0]?.includes(header));
    const [columns, ...rows] = tables[0] ?? [];
    if (tables.length !== 1 || columns?.[0] !== 'Task' || columns.filter(x => x === header).length !== 1 ||
        !columns.includes('ViquiQuAD (F1/EM)') || !columns.includes('CatalanQA (F1/EM)') || rows.length < 6) {
      throw new Error('Missing or ambiguous VilaQuAD table');
    }
    const at = columns.indexOf(header);
    const seen = new Set<string>();
    return rows.map(row => {
      const model = row[0];
      const pair = row[at]?.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
      if (!model || seen.has(model) || row.length !== columns.length || !pair ||
          Number(pair[1]) > 100 || Number(pair[2]) > Number(pair[1])) {
        throw new Error('Invalid VilaQuAD result for ' + model);
      }
      seen.add(model);
      return { model, score: Number(pair[1]), metrics: { em: Number(pair[2]) }, setting: 'CLUB, fine-tuned' };
    });
  },
};
export default board;
