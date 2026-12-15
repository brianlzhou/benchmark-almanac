import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = 'https://endex.ai/research/firmmem-bench';
const pct = (s: string) => {
  if (!/^\d+(?:\.\d+)?%$/.test(s) || parseFloat(s) > 100) throw new Error('Invalid FirmMem percentage');
  return parseFloat(s);
};

const board: Leaderboard = {
  benchmark: 'firmmem-bench', url: feed, feed,
  terms: 'Endex publishes the model scores, weight availability and cost per user on its public research page.',
  headline: 'Endex averages the per-run F1 of factual precision and recall across the full test set. Cost is per user, excluding grading.',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    pareto: { name: 'On the published Pareto frontier', unit: 'count', note: '1 marks a model on the frontier at the prices used by Endex.' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const title = text(html);
    if (!title.includes('Run on November 29, 2026') || !title.includes('calculated per run and then averaged') ||
        !title.includes('default reasoning effort') || !title.includes('Muse Wonder Full, which is Muse Wonder on xhigh'))
      throw new Error('Check the FirmMem release and reasoning settings');
    const data = tables(html).filter(t => t[0]?.map(c => c.text).join('|') === 'Model|Provider|Open weights|F1|Precision|Recall|Cost / user');
    if (data.length !== 1) throw new Error('FirmMem leaderboard missing or duplicated');
    const rows = data[0].slice(1).map(cells => {
      const [name, provider, open, f1, precision, recall, cost] = cells.map(c => c.text);
      const label = cells[0]?.html.match(/<span class="whitespace-nowrap"[^>]*>([^<]+)<\/span>/)?.[1];
      if (cells.length !== 7 || !label || !provider || !['Yes', 'No'].includes(open) || !/^\$\d+\.\d+$/.test(cost))
        throw new Error('FirmMem row format changed');
      // Endex explicitly defines Full as xhigh effort on Muse Wonder. No Mistral checkpoint is named.
      const full = label === 'Muse Wonder Full';
      const model = label === 'Mistral Large 4' ? label + ' (snapshot unspecified)' : guardFrontierSnapshot(label);
      const settings = [full ? 'xhigh' : 'default'];
      if (name.includes('Run on BaseTen')) settings.push('BaseTen');
      if (name.includes('Cost estimated from Bedrock list prices')) settings.push('Bedrock list price estimate');
      return { model, setting: settings.join(', '), date: '2026-11-29', open: open === 'Yes',
        score: pct(f1), cost: Number(cost.slice(1)), metrics: {
          precision: pct(precision), recall: pct(recall), pareto: Number(name.includes('(Pareto frontier)')),
        } };
    });
    return checkedRows(rows, 48, 'FirmMem');
  },
};
export default board;
