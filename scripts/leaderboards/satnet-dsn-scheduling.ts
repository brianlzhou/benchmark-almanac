// AstroAgentBench's initial run used verifier feedback. The README gives one score
// per agent across all five SatNet weeks. Valid counts span all seven mission families.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/Mtrya/AstroAgentBench/main/README.md';
const board: Leaderboard = {
  benchmark: 'satnet-dsn-scheduling', feed, url: 'https://github.com/Mtrya/AstroAgentBench',
  static: 'paper', host: 'AstroAgentBench', harnesses: 'system',
  terms: 'AstroAgentBench publishes the initial evaluation and settings in its public repository.',
  headline: 'Mean normalized score across five held-out SatNet weeks, with missing or invalid submissions scored zero.',
  async fetch() {
    const md = await fetchText(feed);
    const table = markdownTables(md).find(t => t[0][0] === 'Agent system / reference' && t[0].includes('SatNet'));
    if (!table || !md.includes('five per family') || !md.includes('two-hour budget per run') ||
        !md.includes('verifier feedback during solving') || !md.includes('invalid submissions scored zero')) {
      throw new Error('SatNet initial protocol changed');
    }
    const col = table[0].indexOf('SatNet');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      if (/^(Best|Second) solver reference$/.test(r[0])) continue;
      const run = r[0].match(/^(.+?) \+ (.+)$/);
      if (!run || !/^\d+(\.\d+)?$/.test(r[col]) || r.length !== table[0].length) throw new Error('Invalid SatNet run');
      rows.push({ model: run[2], harness: run[1], setting: '2 hours, verifier feedback', score: Number(r[col]) });
    }
    if (rows.length !== 5) throw new Error('Expected five SatNet agents');
    return rows;
  },
};
export default board;
