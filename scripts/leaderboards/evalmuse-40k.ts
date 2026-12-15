// The site's three rankings evaluate different systems. Use the T2I model
// table. SRCC for alignment evaluators and F1 for structure evaluators are
// separate tests and cannot be compared with model alignment scores.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://shh-han.github.io/EvalMuse-Leaderboard/';
const labels: Record<string, string> = {
  object: 'Object', activity: 'Activity', 'animal/human': 'Animal or human', attribute: 'Attribute',
  location: 'Location', food: 'Food', color: 'Color', spatial: 'Spatial', counting: 'Counting',
  material: 'Material', shape: 'Shape', other: 'Other',
};
const key = (s: string) => s.replace('/', '-');
type Entry = { Model: string; Scores: Record<string, { score: number }> };

const board: Leaderboard = {
  benchmark: 'evalmuse-40k', url, feed: url,
  terms: 'The authors serve public leaderboard tables from GitHub Pages. Their project site credits CC BY-SA 4.0.',
  headline: 'FGA-BLIP2 overall alignment score for text-to-image models. The authors list twelve fine-grained alignment scores.',
  parts: Object.fromEntries(Object.entries(labels).map(([field, name]) => [key(field), name])),
  async fetch() {
    const html = await fetchText(url);
    const hash = html.match(/static\/js\/async\/[^}]*?\b133:"([0-9a-f]+)"/)?.[1];
    if (!hash) throw new Error('EvalMuse: missing results file');
    const data = await fetchText(url + 'static/js/async/133.' + hash + '.js');
    const start = data.indexOf('T2I Model Ranking List');
    if (start < 0) throw new Error('EvalMuse: missing T2I ranking');
    const table = jsonAfter<{k: Entry[]}>(data.slice(start), "data:JSON.parse('");
    const rows = table.k.map(r => {
      const read = (name: string) => {
        const v = r.Scores[name]?.score;
        if (!Number.isFinite(v) || v < 0 || v > 1) throw new Error('EvalMuse: invalid ' + name);
        return v;
      };
      if (Object.keys(r.Scores).length !== 13) throw new Error('EvalMuse: category change');
      const metrics = Object.fromEntries(Object.keys(labels).map(k => [key(k), read(k)]));
      return { model: r.Model.trim(), score: read('overall alignment'), metrics };
    });
    return verifyRows(rows, 22, 'EvalMuse');
  },
};
export default board;
