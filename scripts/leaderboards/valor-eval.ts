// VALOR-EVAL. The live project page rounds both averages to tenths.
// Table 3 of arXiv:2404.13874 reports them to hundredths. The five equal-weight
// component scores reproduce all 20 paper averages exactly.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const FEED = 'https://gordonhu608.github.io/VALOR-Eval/';
const dimensions = [
  ['existence', 'Object Existence'],
  ['objectAttribute', 'Object Attribute'],
  ['peopleAttribute', 'People Attribute'],
  ['position', 'Positional Relation'],
  ['comparison', 'Comparative Relation'],
];
const header = ['Model', 'Source', 'Average Faithfulness', 'Average Coverage',
  ...dimensions.flatMap(([, title]) => [title + '(F)', title + '(C)'])];

const board: Leaderboard = {
  benchmark: 'valor-eval',
  url: FEED + '#leaderboard',
  feed: FEED,
  terms: 'The VALOR authors publish this public comparison and invite submissions. Credit the authors for the GPT-4 evaluation.',
  headline: 'Average faithfulness measures how often descriptions agree with the images. Average coverage measures how much of the reference each description includes. Each average gives equal weight to five categories. GPT-4V declined some images containing people.',
  aliases: {
    'InstructBLIP (Vicuna-7B)': 'instructblip-vicuna-7b',
    'LLaVA-1.5 (Vicuna-13B)': 'llava-v1-5-13b',
    'MiniGPT-4 v2 (LLaMA-2-7B)': 'minigpt-v2',
    'mPLUG-Owl2 (LLaMA-2-7B)': 'mplug-owl2-llama2-7b',
    'InternLM-XComposer2': 'internlm-xcomposer2-vl-7b',
  },
  stats: { coverage: { name: 'Average coverage', unit: '%', better: 'higher' } },
  parts: Object.fromEntries(dimensions.flatMap(([key, name]) => [
    [key + 'Faithfulness', { name, group: 'Faithfulness', unit: '%' }],
    [key + 'Coverage', { name, group: 'Coverage', unit: '%' }],
  ])),
  async fetch(): Promise<LeaderboardRow[]> {
    const page = await fetchText(FEED);
    const table = tables(page).find(t => t[0]?.map(c => c.text).join('|') === header.join('|'));
    const note = text(page);
    if (!table || table.length < 11 || !note.includes('both are in percentage') ||
        !note.includes('GPT-4V refrains from generating comments')) {
      throw new Error('VALOR evaluation header or notes changed');
    }
    const names = new Set<string>();
    const rows = table.slice(1).map(cells => {
      const model = cells[0]?.text;
      if (!model || names.has(model) || cells.length !== header.length) throw new Error('VALOR incomplete or duplicate model');
      names.add(model);
      const values = cells.slice(2).map(({ text: value }, i) => {
        const star = model === 'GPT-4V' && i >= 10;
        if (star !== value.endsWith('*')) throw new Error('VALOR qualification changed');
        const token = value.replace(/\s*\*$/, '');
        if (!/^\d+(?:\.\d+)?$/.test(token) || Number(token) > 100) throw new Error('Invalid VALOR percentage');
        return Number(token);
      });
      const metrics: Record<string, number> = {};
      function average(offset: number, field: string) {
        let total = 0;
        for (const [i, [k]] of dimensions.entries()) {
          const value = values[2 + 2 * i + offset];
          metrics[k + field] = value;
          total += value;
        }
        const mean = Number((total / dimensions.length).toFixed(2));
        if (Math.abs(mean - values[offset]) > 0.050001) throw new Error('VALOR overall and parts disagree');
        return mean;
      }
      const score = average(0, 'Faithfulness');
      metrics.coverage = average(1, 'Coverage');
      return { model, score, metrics };
    });
    if (!names.has('GPT-4V')) throw new Error('Missing VALOR GPT-4V qualification');
    return rows;
  },
};
export default board;
