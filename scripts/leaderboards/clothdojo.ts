// The ClothDojo project shows the paper's two tasks and all four test
// conditions per task. Use its published task averages, not rounded cell means.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://clothdojo.github.io/';
const tasks = [['flatten', 'Flattening'], ['fold', 'Folding']] as const;
const conditions = [
  ['SeenSeen', 'Seen garments, seen appearance'], ['SeenUnseen', 'Seen garments, unseen appearance'],
  ['UnseenSeen', 'Unseen garments, seen appearance'], ['UnseenUnseen', 'Unseen garments, unseen appearance'],
] as const;
const models: Record<string, string> = { 'π₀.₅': 'π0.5', 'StarVLA*': 'StarVLA', 'GR00T N1.7': 'GR00T N1.7', 'Diffusion Policy': 'Diffusion Policy' };

const board: Leaderboard = {
  benchmark: 'clothdojo', static: 'paper', url: PAGE + '#leaderboard', feed: PAGE,
  terms: 'The authors display the paper results on the ClothDojo project page. They give no separate reuse terms for the tables.',
  headline: 'The source reports no overall score, so this is the plain mean of the flatten and fold task averages.',
  parts: Object.fromEntries(tasks.flatMap(([task, label]) => [
    [task, { name: label, group: 'Task', unit: '%' as const }],
    ...conditions.map(([suffix, name]) => [task + suffix, { name, group: label, unit: '%' as const }]),
  ])),
  async fetch(): Promise<LeaderboardRow[]> {
    const source = await fetchText(PAGE);
    const found = [...source.matchAll(/<table\b[\s\S]*?<\/table>/gi)].map(m => m[0]);
    const policies = new Map<string, Record<string, number>>();
    for (const [task, label] of tasks) {
      const matching = found.filter(s => text(s.match(/<caption\b[^>]*>([\s\S]*?)<\/caption>/i)?.[1] ?? '') === label + ' success rates (%)');
      if (matching.length !== 1) throw new Error('ClothDojo missing or repeated task');
      const [headers, appearance, ...rows] = tables(matching[0])[0].map(row => row.map(cell => cell.text));
      if (headers.join('|') !== 'Rank|Policy|Average (%) ↓|Seen garments|Unseen garments' ||
          appearance.join('|') !== 'Seen appearance|Unseen appearance|Seen appearance|Unseen appearance' ||
          rows.length !== Object.keys(models).length) throw new Error('ClothDojo table changed');
      for (const row of rows) {
        const model = models[row[1]];
        const metrics = policies.get(model) ?? {};
        if (typeof model !== 'string' || task in metrics || row.length !== 7) throw new Error('ClothDojo unknown or duplicate policy');
        const numbers = row.slice(2).map(cell => {
          if (!/^\d+(?:\.\d+)?$/.test(cell) || +cell > 100) throw new Error('ClothDojo invalid rate');
          return +cell;
        });
        metrics[task] = numbers[0];
        for (const [i, [suffix]] of conditions.entries()) metrics[task + suffix] = numbers[i + 1];
        policies.set(model, metrics);
      }
    }
    return [...policies].map(([model, metrics]) => {
      if (Object.keys(metrics).length !== 10) throw new Error('ClothDojo incomplete policy');
      return { model, score: +((metrics.flatten + metrics.fold) / 2).toFixed(4), metrics };
    });
  },
};
export default board;
