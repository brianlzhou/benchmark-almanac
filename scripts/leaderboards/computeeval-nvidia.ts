import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { siteTable, value, checked } from '../lib/boards/project-site-tables.ts';
import { text } from '../lib/html.ts';

const feed = 'https://developer.nvidia.com/blog/announcing-computeeval-an-open-source-framework-for-evaluating-llms-on-cuda/';

const board: Leaderboard = {
  benchmark: 'computeeval-nvidia', url: feed, feed,
  terms: 'NVIDIA publishes this table in its public ComputeEval announcement. The NVIDIA site terms apply.',
  headline: 'NVIDIA reports pass@1 for ComputeEval 2025.1. Both pass rates are shown as percentages.',
  stats: { pass3: { name: 'Pass@3', unit: '%', better: 'higher' } },
  async fetch() {
    const html = await fetchText(feed);
    if (!/ComputeEval 2025\.1 results/i.test(text(html))) throw new Error('Check ComputeEval edition');
    const data = siteTable(html, 'Model|pass@1|pass@3');
    const percent = (s: string) => Number((value(s) * 100).toPrecision(12));
    return checked(data.map(([name, first, third]) => ({
      model: name.text === 'Google Gemini 2.0 Flash Thinking' ? name.text + ' (snapshot unspecified)' : name.text,
      setting: 'ComputeEval 2025.1', score: percent(first.text), metrics: { pass3: percent(third.text) },
    })), 0, 100);
  },
};
export default board;
