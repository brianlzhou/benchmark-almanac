// The project has two tables, one for direct answers and one for chain-of-thought.
// Preserve the project's labels for the ten concepts and the original MCQ V headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { parseHtmlTables, guardSnapshot, isRefRow } from '../lib/boards/np-r2-tables.ts';

const url = 'https://mbzuai-oryx.github.io/VideoMathQA';
const concepts = ['GAng', 'GAre', 'GLen', 'Chart', 'Stat', 'Arth', 'Topo', 'Grph', 'Cntg', 'Pzle'];
const keys = ['mcqSub', 'mbinV', 'mbinSub', ...concepts.map(c => 'concept' + c),
  'shortDuration', 'mediumDuration', 'longDuration'];
const columns = ['V', '+Sub', 'V', '+Sub', ...concepts, 'Short', 'Med', 'Long'];

function value(s: string): number {
  if (!/^\d+(?:\.\d+)?$/.test(s) || Number(s) > 100) throw new Error('VideoMathQA: invalid result ' + s);
  return Number(s);
}

export default {
  benchmark: 'videomathqa', static: 'paper',
  url, feed: url,
  terms: 'The authors publish the direct and chain-of-thought results of arXiv:2506.05349 on the VideoMathQA project page.',
  headline: 'Video-only multiple-choice accuracy (MCQ V). Unmarked rows use direct answers. The website sorts by multi-binary accuracy with subtitles.',
  aliases: { 'GPT-o4-mini': 'o4-mini' },
  stats: {
    mcqSub: { name: 'MCQ with subtitles', unit: '%', better: 'higher' },
    mbinV: { name: 'Multi-binary video-only', unit: '%', better: 'higher' },
    mbinSub: { name: 'Multi-binary with subtitles', unit: '%', better: 'higher' },
    cotStep: { name: 'CoT step score', unit: 'score', better: 'higher' },
  },
  parts: {
    ...Object.fromEntries(concepts.map(name => ['concept' + name, { name, group: 'Mathematical concept', unit: '%' }])),
    shortDuration: { name: 'Short videos', group: 'Duration', unit: '%', better: 'higher' },
    mediumDuration: { name: 'Medium videos', group: 'Duration', unit: '%', better: 'higher' },
    longDuration: { name: 'Long videos', group: 'Duration', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = parseHtmlTables(await fetchText(url));
    const out: LeaderboardRow[] = [];
    for (const cot of [false, true]) {
      const header = '#|Models|Size|MCQ|MBin|Mathematic Concepts|Duration' + (cot ? '|CoT Step Score' : '');
      const found = tables.filter(t => t[0].join('|') === header && t[1].join('|') === columns.join('|'));
      if (found.length !== 1) throw new Error('VideoMathQA: missing or ambiguous table');
      const seen = new Set<string>();
      for (const r of found[0].slice(2)) {
        const [, name, size] = r;
        if (!name || isRefRow(name) || r.length !== (cot ? 21 : 20) || !/^(?:-|\d+B)$/.test(size)) {
          throw new Error('VideoMathQA: malformed entry');
        }
        const params = size === '-' ? undefined : Number(size.slice(0, -1));
        const model = guardSnapshot(params && !name.endsWith(size) ? name + '-' + size : name);
        if (seen.has(model)) throw new Error('VideoMathQA: duplicate ' + model);
        seen.add(model);
        const metrics = Object.fromEntries(keys.map((k, i) => [k, value(r[4 + i])]));
        if (cot) metrics.cotStep = value(r[20]);
        out.push({ model, score: value(r[3]), params, setting: cot ? 'Chain-of-thought' : undefined, metrics });
      }
      if (seen.size < (cot ? 12 : 29)) throw new Error('VideoMathQA: incomplete results');
    }
    return out;
  },
} satisfies Leaderboard;
