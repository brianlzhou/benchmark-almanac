import type { Leaderboard } from './types.ts';
import { readRoboSimReady, roboFeed, roboHome } from '../lib/boards/robosimready.ts';
import { roboTables } from '../lib/boards/robosimready-tables.ts';
import { preservePublishedResults } from '../lib/boards/preserve-published-results.ts';
import { fetchText } from '../lib/util.ts';

const read = () => readRoboSimReady(url => fetchText(url, { redirect: 'error' }, 1));
const note = 'The authors calculate this track score from the displayed category scores. Interaction carries half the weight.';

export default {
  benchmark: 'robosimready', url: roboHome + '#leaderboard', feed: roboFeed,
  terms: 'The authors link public JSON results and figure data from the project site.',
  harnesses: 'system',
  parts: {
    scenes: { name: 'Scenes', note }, objects: { name: 'Objects', note }, demos: { name: 'Demonstrations', note },
  },
  stats: {
    minutes: { name: 'Wall time', unit: 'minutes', better: 'lower', note: 'Mean wall time per session.' },
    input: { name: 'Input tokens', unit: 'millions', note: 'Mean per session, including cache reads and writes.' },
  },
  async fetch() { return (await read()).rows; },
  async fetchWithTables(resolve, retrieved) {
    const { rows, summary, figures } = await read();
    preservePublishedResults('robosimready', rows, resolve);
    return { rows, tables: { robosimready: roboTables(summary, figures, resolve, retrieved) } };
  },
} satisfies Leaderboard;
