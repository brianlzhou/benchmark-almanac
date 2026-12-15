// Interaction2Code project site, Leaderboard, Implement Rate, six Average rows. The four other columns and three prompt rows supply secondary measures.
import type { Leaderboard } from './types.ts';
import { checked, grid } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn } from '../lib/boards/doi-source-table.ts';
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://webpai.github.io/Interaction2Code/';

export default {
  benchmark: 'interaction2code',
  url: 'https://webpai.github.io/Interaction2Code/',
  feed,
  terms: 'The Interaction2Code authors publish their project site under CC BY-SA 4.0.',
  headline: 'The authors report the average implementation rate across Direct, CoT and Mark prompts. The leaderboard shows the rate as a percentage.',
  aliases: {
    'GPT-4o-20240806': 'gpt-4o-aug-2024',
    'Claude-3.5-Sonnet-20240620': 'claude-3-5-sonnet',
  },
  stats: {
    direct_clip: { name: 'Direct CLIP', unit: 'score', better: 'higher' },
    direct_ssim: { name: 'Direct SSIM', unit: 'score', better: 'higher' },
    direct_text: { name: 'Direct Text', unit: 'score', better: 'higher' },
    direct_position: { name: 'Direct Position', unit: 'score', better: 'higher' },
    direct_rate: { name: 'Direct Implementation rate', unit: '%', better: 'higher' },
    cot_clip: { name: 'CoT CLIP', unit: 'score', better: 'higher' },
    cot_ssim: { name: 'CoT SSIM', unit: 'score', better: 'higher' },
    cot_text: { name: 'CoT Text', unit: 'score', better: 'higher' },
    cot_position: { name: 'CoT Position', unit: 'score', better: 'higher' },
    cot_rate: { name: 'CoT Implementation rate', unit: '%', better: 'higher' },
    mark_clip: { name: 'Mark CLIP', unit: 'score', better: 'higher' },
    mark_ssim: { name: 'Mark SSIM', unit: 'score', better: 'higher' },
    mark_text: { name: 'Mark Text', unit: 'score', better: 'higher' },
    mark_position: { name: 'Mark Position', unit: 'score', better: 'higher' },
    mark_rate: { name: 'Mark Implementation rate', unit: '%', better: 'higher' },
    average_clip: { name: 'Average CLIP', unit: 'score', better: 'higher' },
    average_ssim: { name: 'Average SSIM', unit: 'score', better: 'higher' },
    average_text: { name: 'Average Text', unit: 'score', better: 'higher' },
    average_position: { name: 'Average Position', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = (await fetchText(feed)).replace(/<!--[\s\S]*?-->/g, '');
    const table = tables(html).map(grid).find(t => t[0].join('|') === 'Model|Prompt|CLIP|SSIM|Text|Position|Implement Rate');
    if (!table || (table.length - 1) % 4) throw new Error('Interaction2Code leaderboard layout changed');
    const data = table.slice(1);
    const rows = [];
    for (let i = 0; i < data.length; i += 4) {
      const group = data.slice(i, i + 4);
      const model = group[0][0];
      if (group.some(r => r[0] !== model || r.length !== 7) || group.map(r => r[1]).join('|') !== 'Direct|CoT|Mark|Average') {
        throw new Error('Incomplete Interaction2Code result for ' + model);
      }
      const metrics: Record<string, number> = {};
      for (const [, prompt, ...cells] of group) {
        const label = prompt.toLowerCase() + '_';
        ['clip', 'ssim', 'text', 'position'].forEach((key, j) => { metrics[label + key] = numberIn(cells[j]); });
        if (prompt !== 'Average') metrics[label + 'rate'] = Number((100 * numberIn(cells[4])).toFixed(2));
      }
      rows.push({ model, score: Number((100 * numberIn(group[3][6])).toFixed(2)), metrics });
    }
    return checked(rows, 6);
  },
} satisfies Leaderboard;
