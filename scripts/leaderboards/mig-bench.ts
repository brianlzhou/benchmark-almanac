// Both MIG-Bench pages show Migician. The second page labels six other runs with "(CoT)".
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { stripComments } from '../lib/boards/lb-w3-webb-utils.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { readScore, scoreColumns } from '../lib/boards/project-score-columns.ts';

const feed = 'https://migician-vg.github.io/';
const parts = {
  staticDiff: 'Static Diff', robustDiff: 'Robust Diff', commonObject: 'Common Object',
  tracking: 'Object Tracking', multiView: 'Multi-view', region: 'Region Locating',
  referring: 'Referring Grounding', group: 'Group Grounding', reasoning: 'Reasoning', core: 'CoRe',
};
const header = ['Rank', 'Model', 'AVE', ...Object.values(parts)].join('|');
const medals = new Map([['gold', 1], ['silver', 2], ['#cd7f32', 3]]);
const board: Leaderboard = {
  benchmark: 'mig-bench',
  url: feed + '#leaderboard',
  feed,
  terms: 'The Migician project publishes the leaderboard on its website and gives no separate license for the scores.',
  headline: 'MIG-Bench reports AVE across ten multi-image grounding tasks and marks chain-of-thought runs with CoT.',
  // Exact labels used by the OmniDocBench and LiveSports-3K importers.
  aliases: { 'InternVL2-76B': 'internvl2-llama3-76b', 'LLaVA-OV-72B': 'llava-onevision-72b' },
  parts,
  stats: {
    medalRank: { name: 'Medal place', unit: 'count', better: 'lower', note: 'Each table marks its first three places with medals.' },
  },
  async fetch() {
    const html = stripComments(await fetchText(feed));
    const section = html.split('id="leaderboard"')[1]?.split('</section>')[0];
    if (!html.includes('MIG-Bench') || !section) throw new Error('Missing MIG-Bench leaderboard');
    const pages = tables(section);
    if (pages.length !== 2 || !section.includes('id="tablePage1"') || !section.includes('id="tablePage2"')) throw new Error('MIG-Bench page count changed');
    const rows: LeaderboardRow[] = [];
    let reference: LeaderboardRow | undefined;
    for (const [page, [columns, ...data]] of pages.entries()) {
      if (columns?.map(c => c.text).join('|') !== header) throw new Error('MIG-Bench columns changed');
      if (data.filter(r => r[1]?.text === 'Migician').length !== 1)
        throw new Error('Missing or duplicate Migician reference');
      for (const cells of data) {
        const [rank, name, average, ...scores] = cells;
        const cot = name.text.endsWith('(CoT)');
        const label = name.text.replace(/\s*\(CoT\)$/, '');
        // The catalog lists both 240728 and 241101, while the site supplies no date.
        const model = label === 'mPLUG-Owl3' ? label + ' (snapshot unspecified)' : guardFrontierSnapshot(label);
        if (cot !== (page === 1 && model !== 'Migician')) throw new Error('Check MIG-Bench CoT settings');
        const metrics = scoreColumns(Object.keys(parts), scores.map(c => c.text));
        if (rank.text) throw new Error('Unexpected MIG-Bench rank label');
        if (rank.html.trim()) {
          const color = rank.html.match(/color:\s*([#\w]+);/i)?.[1];
          const place = color && medals.get(color);
          if (!place || !rank.html.includes('fa-medal')) throw new Error('Unknown MIG-Bench medal');
          metrics.medalRank = place;
        }
        const row = { model, score: readScore(average.text), metrics, ...(cot ? { setting: 'CoT' } : {}) };
        if (model === 'Migician' && !cot) {
          if (page === 0) reference = row;
          else {
            if (JSON.stringify(reference) !== JSON.stringify(row)) throw new Error('Conflicting Migician reference rows');
            continue;
          }
        }
        rows.push(row);
      }
    }
    return checkedRows(rows, 16, 'MIG-Bench');
  },
};
export default board;
