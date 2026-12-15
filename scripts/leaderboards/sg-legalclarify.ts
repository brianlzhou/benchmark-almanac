// SG-LegalClarify tests legal question answering and selective clarification on Singapore law.
// Table 2 gives mandatory rubric scores as percentages in closed-book and web-enabled settings.
// The reported uncertainty is the sample standard deviation over the retained seeds.
import type { Leaderboard } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2611.19643';
const board: Leaderboard = {
  benchmark: 'sg-legalclarify', url: feed, feed, static: 'paper',
  terms: 'The authors publish their paper under the license linked at https://arxiv.org/abs/2611.19643.',
  stats: {
    medianDuration: { name: 'Median web-enabled duration', unit: 'seconds', better: 'lower',
      note: 'Table 11 measures wall-clock time from prompt to final answer including generation and tool calls.' },
  },
  async fetch() {
    const tables = inlinePaperTables(await paperHtml(feed));
    const table = tables.find(t => t[0].join('|') === '|Model|Closed book|Web enabled');
    if (!table) throw new Error('Missing combined mandatory scores');
    const search = tables.find(t => t[0][1] === 'Model' && t[0][7] === 'Duration (median, s)');
    if (!search) throw new Error('Missing web search durations');
    // Section 3.1 lists both SEA-LION versions. Table 11 shortens their names.
    const table11: Record<string, string> = {
      'Qwen3.7 Plus': 'Qwen 3.7 Plus ∗',
      'Llama 4 Scout': 'Llama 4 Scout †',
      'Qwen3.6 27B': 'Qwen 3.6 27B',
      'Qwen-SEA-LION v4.5 27B': 'Qwen-SEA-LION 27B',
      'Gemma-SEA-LION v4 27B': 'Gemma-SEA-LION 27B',
    };
    const durations = new Map(search.slice(1).map(r => [r[1], numberCell(r[7])]));
    if (durations.size !== search.length - 1) throw new Error('Duplicate web search model');
    const rows = table.slice(1).flatMap(([,model,...cells]) => cells.map((cell,i) => {
      const trials = cell.includes('\\dagger') ? 1 : cell.includes('^{*}') ? 2 : 3;
      const numbers = cell.replace(/\^\{(?:\*|\\dagger)\}/g, '').replaceAll('\\!', '').split('\\pm').map(numberCell);
      if (numbers.length !== (trials === 1 ? 1 : 2)) throw new Error('Invalid run summary for ' + model);
      const metrics: Record<string, number> = {};
      if (trials > 1) metrics.std = numbers[1];
      if (i === 1) {
        const duration = durations.get(table11[model] ?? model);
        if (duration === undefined) throw new Error('Missing median duration for ' + model);
        metrics.medianDuration = duration;
      }
      return {model, setting: i === 0 ? 'Closed book' : 'Web enabled', trials, score: numbers[0], metrics};
    }));
    return checked(rows,38);
  },
};
export default board;
