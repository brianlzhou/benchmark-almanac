import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = 'https://endex.ai/research/firmmem-bench';
// The November 29 label stayed on the page when December releases joined the table.
// Keep that date only for the earlier comparison. Future additions need their own evidence.
const november = new Set([
  'Claude Haiku 4.5', 'Claude Haiku 5.5', 'Claude Opus 4.5', 'Claude Opus 4.6', 'Claude Opus 4.7',
  'Claude Opus 4.8', 'Claude Opus 5', 'Claude Opus 5.5', 'Claude Sonnet 4.6', 'Claude Sonnet 5',
  'Claude Sonnet 5.5', 'DeepSeek V4.1 Flash 1017', 'GLM 5.3', 'GLM 5.4', 'GPT-4.1 mini',
  'GPT-4o mini', 'GPT-5', 'GPT-5 mini', 'GPT-5.1', 'GPT-5.2',
  'GPT-5.4', 'GPT-5.4 mini', 'GPT-5.4 nano', 'GPT-5.5', 'GPT-5.6 Luna',
  'GPT-5.6 Sol', 'GPT-5.6 Terra', 'GPT-6 Astra', 'GPT-6 Luna', 'GPT-6 Sol',
  'GPT-6.1 Sol', 'GPT-6.1 Terra', 'GPT-6.2 Astra', 'GPT-6.2 Sol', 'Gemini 4 Argon',
  'Gemini 4 Carbon', 'Gemini 4 Hydrogen', 'Gemini 4 Neon', 'Grok 4.7', 'Hy4',
  'Inkling 2 Small', 'Kimi K3.1 Pro', 'MiMo V2.6 Pro', 'Mistral Large 4', 'Muse Ember 1.0',
  'Muse Wonder', 'Muse Wonder Full',
]);
const december = ['DeepSeek V4.1 Flash 1214', 'Ergo 1.0', 'GPT-6.3 Astra', 'Muse Ember 1.1'];

const pct = (s: string) => {
  if (!/^\d+(?:\.\d+)?%$/.test(s) || parseFloat(s) > 100) throw new Error('Invalid FirmMem percentage');
  return parseFloat(s);
};

const board: Leaderboard = {
  benchmark: 'firmmem-bench', url: feed, feed,
  terms: 'The Endex website prohibits scraping. Imports are paused pending permission. https://endex.ai/agent-policy',
  headline: 'Endex averages the per-run F1 of factual precision and recall across the full test set. Cost is per user, excluding grading. Endex dates the comparison November 29, 2026. It gives no separate run dates for the December releases.',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    pareto: { name: 'On the published Pareto frontier', unit: 'count', note: '1 marks a model on the frontier at December 16, 2026 prices.' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const title = text(html);
    if (!title.includes('Run on November 29, 2026') || !title.includes('Pareto frontier at Dec 16, 2026 prices') ||
        !title.includes('calculated per run and then averaged') ||
        !title.includes('default reasoning effort') || !title.includes('Muse Wonder Full, which is Muse Wonder on xhigh'))
      throw new Error('Check the FirmMem release and reasoning settings');
    const data = tables(html).filter(t => t[0]?.map(c => c.text).join('|') === 'Model|Provider|Open weights|F1|Precision|Recall|Cost / user');
    if (data.length !== 1) throw new Error('FirmMem leaderboard missing or duplicated');
    const labels = new Set<string>();
    const rows = data[0].slice(1).map(cells => {
      const [name, provider, open, f1, precision, recall, cost] = cells.map(c => c.text);
      const label = cells[0]?.html.match(/<span class="whitespace-nowrap"[^>]*>([^<]+)<\/span>/)?.[1];
      if (cells.length !== 7 || !label || !provider || !['Yes', 'No'].includes(open) || !/^\$\d+\.\d+$/.test(cost))
        throw new Error('FirmMem row format changed');
      if (labels.has(label)) throw new Error('Repeated FirmMem model');
      labels.add(label);
      // Endex explicitly defines Full as xhigh effort on Muse Wonder. No Mistral checkpoint is named.
      const full = label === 'Muse Wonder Full';
      const model = label === 'Mistral Large 4' ? label + ' (snapshot unspecified)' : guardFrontierSnapshot(label);
      const settings = [full ? 'xhigh' : 'default'];
      if (name.includes('Run on BaseTen')) settings.push('BaseTen');
      if (name.includes('Cost estimated from Bedrock list prices')) settings.push('Bedrock list price estimate');
      return { model, setting: settings.join(', '), date: november.has(label) ? '2026-11-29' : undefined, open: open === 'Yes',
        score: pct(f1), cost: Number(cost.slice(1)), metrics: {
          precision: pct(precision), recall: pct(recall), pareto: Number(name.includes('(Pareto frontier)')),
        } };
    });
    for (const label of [...november, ...december]) {
      if (!labels.has(label)) throw new Error('Missing FirmMem model: ' + label);
    }
    return checkedRows(rows, 51, 'FirmMem');
  },
};
export default board;
