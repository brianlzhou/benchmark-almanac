import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/np-r2-tables.ts';
import { byColumn, decimal, projectRows, projectTable } from '../lib/boards/project-results.ts';

const feed = 'https://mt-video-bench.github.io/';
const parts = {
  or: 'Perceptivity · Object reference',
  mr: 'Perceptivity · Memory recall',
  cs: { name: 'Perceptivity · CS', note: 'The paper calls CS content summary. The leaderboard labels it content memory.' },
  ar: 'Interactivity · Answer refusal',
  ts: 'Interactivity · Topic shifting',
  pi: 'Interactivity · Proactive interaction',
};

export default {
  benchmark: 'mt-video-bench',
  url: feed + '#leaderboard',
  feed,
  terms: 'Public MT-Video-Bench project leaderboard, with the protocol in arXiv:2510.17722.',
  headline: 'Published overall score across 1,000 multi-turn video dialogues. The leaderboard distinguishes thinking modes.',
  parts,
  async fetch() {
    const rows = projectTable(await fetchText(feed), {
      header: [
        [['#', 1, 2], ['Models', 1, 2], ['Overall (%)', 1, 2], ['Perceptivity (%)', 3], ['Interactivity (%)', 3]],
        ['OR', 'MR', 'CS', 'AR', 'TS', 'PI'],
      ],
      width: 9, min: 24,
    });
    return projectRows(rows, (r) => {
      const mode = r[1].match(/\s*\((No )?Think\)$/i);
      const model = guardSnapshot(mode ? r[1].slice(0, mode.index) : r[1]);
      const setting = mode ? (mode[1] ? 'non-thinking' : 'thinking') : undefined;
      return { model, setting, score: decimal(r[2]), metrics: byColumn(r, Object.keys(parts), 3) };
    });
  },
} satisfies Leaderboard;
