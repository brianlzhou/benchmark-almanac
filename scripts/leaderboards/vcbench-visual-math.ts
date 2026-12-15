import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://alibaba-damo-academy.github.io/VCBench/index.html#Leaderboard1';
const FEED = 'https://alibaba-damo-academy.github.io/VCBench/index.html';

const board: Leaderboard = {
  benchmark: 'vcbench-visual-math',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  aliases: {
    'Mistral-Small-3.1-24B': 'mistral-small-3-1',
  },
  parts: {
    calendar: { name: 'Calendar', group: 'Time and Calendar' },
    clock: { name: 'Clock', group: 'Time and Calendar' },
    direction: { name: 'Direction', group: 'Space and Location' },
    location: { name: 'Location', group: 'Space and Location' },
    place: { name: 'Place', group: 'Space and Location' },
    angle: { name: 'Angle', group: 'Geometry and Shapes' },
    quad: { name: 'Quad', group: 'Geometry and Shapes' },
    rectangular: { name: 'Rectangular', group: 'Geometry and Shapes' },
    shape: { name: 'Shape', group: 'Geometry and Shapes' },
    triangle: { name: 'Triangle', group: 'Geometry and Shapes' },
    cube: { name: 'Cube', group: 'Objects and Motion' },
    move: { name: 'Move', group: 'Objects and Motion' },
    reasoning: { name: 'Reasoning', group: 'Reasoning and Observation' },
    observe: { name: 'Observe', group: 'Reasoning and Observation' },
    order: { name: 'Order', group: 'Organization and Pattern' },
    pattern: { name: 'Pattern', group: 'Organization and Pattern' },
    weight: { name: 'Weight', group: 'Organization and Pattern' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const table = tables(html).find((t) => t[0]?.some((c) => /^Avg\.$/i.test(c.text)));
    if (!table) throw new Error('VCBench leaderboard table not found');

    const keys = [
      'calendar', 'clock', 'direction', 'location', 'place',
      'angle', 'quad', 'rectangular', 'shape', 'triangle',
      'cube', 'move', 'reasoning', 'observe', 'order', 'pattern', 'weight',
    ];
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      if (r.length < 19) continue;
      const name = cleanModelName(r[0].text);
      const score = num(r[1]?.text);
      if (!name || score === undefined) continue;

      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys.length; i++) {
        const v = num(r[2 + i]?.text);
        if (v !== undefined) metrics[keys[i]] = v;
      }

      rows.push({
        model: guardSnapshot(name),
        score,
        metrics,
      });
    }
    if (!rows.length) throw new Error('No VCBench rows parsed');
    return rows;
  },
};

export default board;
