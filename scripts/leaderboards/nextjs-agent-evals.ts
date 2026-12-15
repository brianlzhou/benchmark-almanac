// Vercel moved the earlier public pass@4 study to /evals/agents-md.
// The new /evals page measures different tasks and permits a single attempt.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const feed = 'https://nextjs.org/evals/agents-md';
const header = 'Model|Agent|Avg Duration|Avg cost|Success Rate|With AGENTS.md*';

export function nextAgentsRows(html: string): LeaderboardRow[] {
  const groups = html.split(/<h2\b[^>]*>\s*Current evals\s*<\/h2>/i);
  const matches = tables(groups.length === 2 ? groups[1] : html).filter(t =>
    t[0]?.map(c => c.text.replace(/\s+\*$/, '*')).join('|') === header);
  if (matches.length !== 2 || !html.includes('Current evals') || !html.includes('Previously measured') ||
      html.indexOf('Current evals') > html.indexOf('Previously measured') || matches[0].length < 18)
    throw new Error('Next.js AGENTS.md comparison changed');
  const percent = (cell: string) => {
    if (!/^\d+(?:\.\d+)?\s*%$/.test(cell) || parseFloat(cell) > 100) throw new Error('Invalid Next.js success rate');
    return parseFloat(cell);
  };
  const seen = new Set<string>();
  return matches[0].slice(1).map(row => {
    const [name, harness, time, price, score, docs] = row.map(c => c.text);
    const id = JSON.stringify([name, harness]);
    if (row.length !== 6 || !name || !harness || seen.has(id) || /,\s*20\d{2}$/.test(name) ||
      !/^\d+(?:\.\d+)?s$/.test(time) || (price !== 'N/A' && !/^\$\d+(?:\.\d+)?$/.test(price)))
      throw new Error('Invalid Next.js AGENTS.md row');
    seen.add(id);
    const effort = name.match(/\s+\(([\w-]+)\)$/);
    return { model: effort ? name.slice(0, effort.index) : name, harness, setting: effort?.[1].toLowerCase(),
      score: percent(score), cost: price === 'N/A' ? undefined : Number(price.slice(1)), metrics: { latency: parseFloat(time), withDocs: percent(docs) } };
  });
}

const board: Leaderboard = {
  benchmark: 'nextjs-agent-evals', harnesses: 'system', url: feed, feed,
  terms: 'Vercel publishes the earlier public AGENTS.md comparison and a separate historical table at https://nextjs.org/evals/agents-md.',
  headline: 'Success in up to four attempts without the documentation pointer. The second success rate uses the AGENTS.md pointer.',
  stats: {
    latency: { name: 'Average duration', unit: 'seconds', better: 'lower' },
    withDocs: { name: 'With AGENTS.md', unit: '%', better: 'higher' },
  },
  async fetch() { return nextAgentsRows(await fetchText(feed)); },
};
export default board;
