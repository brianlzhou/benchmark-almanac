// Kamai's November revision uses agents and different matching rules. The
// August publisher commit contains both original six-system score tables.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { createHash } from 'node:crypto';

const revision = 'b855483786285ee31120c2e5e03f985810bf7b08';
const project = 'KamaiEnterprises/aec-geometric-bench/';
const page = 'https://github.com/' + project + 'blob/' + revision + '/README.md';
const feed = 'https://raw.githubusercontent.com/' + project + revision + '/README.md';
const roster = ['Kamai', 'Gemini 3.7 Flash', 'Gemini 3.1 Pro', 'Claude Opus 5', 'Claude Fable 5', 'GPT-5.6 Sol'];
const columns = 'system|P|R|F1|wall px|area px|area inst';

export function augustRows(source: string): LeaderboardRow[] {
  function table(id: '312' | '15, the fifteen released sheets') {
    const heading = '## Results on AEC-Geometric-Bench-' + id;
    const matches = source.split(/^## /m).filter(s => s.split(/\r?\n/, 1)[0] === heading.slice(3));
    const grids = matches.length === 1 ? markdownTables(matches[0]) : [];
    const [head, ...rows] = grids[0] ?? [];
    if (grids.length !== 1 || head?.join('|') !== columns || rows.length !== roster.length ||
        !roster.every(label => rows.some(r => r[0] === label)))
      throw new Error('Review August AEC scope or participants on ' + id);
    return new Map(rows.map(([label, ...cells]) => {
      if (cells.length !== 6 || cells.some(c => !/^(?:0\.\d{3}|1\.000)$/.test(c)))
        throw new Error('Invalid August AEC score for ' + label);
      return [label, cells.map(Number)];
    }));
  }
  const full = table('312');
  const released = table('15, the fifteen released sheets');
  return roster.map(model => {
    const [precision, recall, score, wall, area, instance] = full.get(model)!;
    const [releasedPrecision, releasedRecall, releasedF1, releasedWall, releasedArea, releasedInstance] = released.get(model)!;
    return { model, score, metrics: { precision, recall, wall, area, instance, releasedPrecision, releasedRecall,
      releasedF1, releasedWall, releasedArea, releasedInstance } };
  });
}

const board: Leaderboard = {
  benchmark: 'aec-geometric-bench-kamai',
  url: page,
  feed,
  terms: 'Kamai publishes the August results in the pinned README. Its dataset uses CC BY-NC 4.0 and its scorer uses Apache 2.0.',
  parts: { wall: 'Wall pixel F1', area: 'Area pixel F1', instance: 'Area instance F1', releasedF1: 'Object F1 on 15 released sheets', releasedWall: 'Wall pixel F1 on 15 released sheets', releasedArea: 'Area pixel F1 on 15 released sheets', releasedInstance: 'Area instance F1 on 15 released sheets' },
  stats: {
    precision: { name: 'Precision', unit: 'score', better: 'higher', note: 'Stored from 0 to 1.' },
    recall: { name: 'Recall', unit: 'score', better: 'higher', note: 'Stored from 0 to 1.' },
    releasedPrecision: { name: 'Released-sheet precision', unit: 'score', better: 'higher', note: 'Precision on 15 released sheets, stored from 0 to 1.' },
    releasedRecall: { name: 'Released-sheet recall', unit: 'score', better: 'higher', note: 'Recall on 15 released sheets, stored from 0 to 1.' },
  },
  async fetch() {
    const source = await fetchText(feed);
    if (createHash('sha256').update(source).digest('hex') !== '53d645e16c5b2d971c5c029b82d7c35de288e0dd3053566041c23357700f4f8f')
      throw new Error('Review August AEC release');
    return augustRows(source);
  },
};
export default board;
