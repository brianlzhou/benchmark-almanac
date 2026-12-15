// QuAIL tests reading comprehension across nine question types, including unanswerable questions, scored by accuracy.
// Reads Table 3 from the AAAI 2020 paper PDF with overall accuracy (All) and all nine question-type accuracies.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://ojs.aaai.org/index.php/AAAI/article/download/6398/6254';

const QTYPES: [string, string, string][] = [
  ['temporalOrder', 'Temporal order', 'Text-based'],
  ['coreference', 'Coreference', 'Text-based'],
  ['causality', 'Causality', 'Text-based'],
  ['factual', 'Factual', 'Text-based'],
  ['subsequentState', 'Subsequent state', 'Text-based'],
  ['eventDuration', 'Event duration', 'World knowledge'],
  ['entityProperties', 'Entity properties', 'World knowledge'],
  ['beliefStates', 'Belief states', 'World knowledge'],
  ['unanswerable', 'Unanswerable questions', 'Unanswerable'],
];

const board: Leaderboard = {
  benchmark: 'quail',
  static: 'paper',
  url: 'https://ojs.aaai.org/index.php/AAAI/article/view/6398',
  feed: FEED,
  terms: 'Open-access AAAI 2020 proceedings PDF at https://ojs.aaai.org/index.php/AAAI/article/view/6398.',
  parts: Object.fromEntries(QTYPES.map(([k, name, group]) => [k, { name, group, unit: '%' }])),
  async fetch() {
    const paper = await pdfText(FEED);
    const block = paper.split('Table 3: Accuracy of baseline models on QuAIL')[0]?.split('Text-based questions').at(-1);
    if (!block?.includes('BERT') || !block.includes('TriAN')) {
      throw new Error('QuAIL Table 3 missing');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of block.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9._-]+)\s+((?:\d+\.\d+\s+){9})(\d+\.\d+)\s*$/);
      if (!m) continue;
      const model = m[1].trim();
      const vals = m[2].trim().split(/\s+/).map(Number);
      const score = Number(m[3]);
      const metrics: Record<string, number> = {};
      QTYPES.forEach(([k], idx) => { metrics[k] = vals[idx]; });
      rows.push({ model, score, metrics });
    }
    return checked(rows, 7);
  },
};

export default board;
