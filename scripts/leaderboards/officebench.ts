// The live board publishes Overall independently of the three app-count columns.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { readScore, resultCells, scoreColumns } from '../lib/boards/project-score-columns.ts';

const feed = 'https://raw.githubusercontent.com/zlwang-cs/OfficeBench/HEAD/README.md';
const parts = { singleApp: 'Single app (93 tasks)', twoApps: 'Two apps (95 tasks)', threeApps: 'Three apps (112 tasks)' };

const board: Leaderboard = {
  benchmark: 'officebench',
  url: 'https://github.com/zlwang-cs/OfficeBench',
  feed,
  terms: 'The OfficeBench team publishes this public leaderboard in its README without separate terms for the scores.',
  headline: 'OfficeBench reports the overall success percentage across all 300 office tasks.',
  parts,
  // Preserve the README labels, including the "Gemni" spelling. The supported-model section names Gemini.
  aliases: {
    'Gemni-1.5 Flash (May 2024)': 'gemini-1-5-flash-may-2024',
    'Gemni-1.5 Pro (May 2024)': 'gemini-1-5-pro-may-2024',
    'GPT-4 Turbo (2024-04-09)': 'gpt-4-turbo-apr-2024',
    'GPT-4 Omni (2024-05-13)': 'gpt-4o-may-2024',
  },
  async fetch() {
    const data = resultCells(markdownTables(await fetchText(feed)),
      ['LLM Agents|Single App (93)|Two Apps (95)|Three Apps (112)|Overall (300)'], 'OfficeBench');
    const groups = ['Proprietary Models', 'Open-weights Models'];
    let open: boolean | undefined;
    const rows: LeaderboardRow[] = [];
    for (const [name, ...values] of data) {
      if (values.length !== 4) throw new Error('OfficeBench column count changed');
      if (values.every(v => !v)) {
        if (name !== groups.shift()) throw new Error('Check OfficeBench weight groups');
        open = name === 'Open-weights Models';
        continue;
      }
      if (open === undefined) throw new Error('OfficeBench weight group missing');
      const score = readScore(values[3]);
      const metrics = scoreColumns(Object.keys(parts), values.slice(0, -1));
      rows.push({ model: guardFrontierSnapshot(name), open, score, metrics });
    }
    if (!rows.some(r => r.open) || !rows.some(r => !r.open)) throw new Error('OfficeBench group missing');
    return checkedRows(rows, 8, 'OfficeBench');
  },
};
export default board;
