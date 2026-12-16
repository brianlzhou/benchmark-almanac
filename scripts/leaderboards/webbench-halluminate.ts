// WebBench has two task sets. Read the source's assignment to Autonomous or Copilot
// independently of the participant name. The two sets cannot establish a product lift.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { check, checked, guard } from '../lib/boards/companion-paper.ts';

const FEED = 'https://webbench.ai/assets/index-BZfRa_LN.js';
type Result = { id: string; model: string; organization: string; score: number; category: string; date: string };

// Both reviewed arrays come from a content-addressed asset. A changed grouping needs review.
export function parse(source: string) {
  const groups = [...source.matchAll(/\b(nC|rC)=(\[\{id:.*?\}\])/g)];
  check(groups.length === 2 && groups[0][1] === 'nC' && groups[1][1] === 'rC', 'WebBench arrays');
  check(source.includes('l=s(nC),a=s(rC)') &&
    source.includes('o==="main"?w.jsx(pf,{data:l}):w.jsx(pf,{data:a})'), 'WebBench tab mapping');
  const rows: LeaderboardRow[] = [];
  for (const [i, match] of groups.entries()) {
    const block = match[2];
    guard('WebBench ' + match[1], block, i === 0
      ? 'cccd8a818118256cd8466a71dd10e555f5ce9c74edb008feafdf8cf7956e5499'
      : 'f32504ed7de2cb532decd0cfdf4353928bbb126000080effe476cef0823d995f');
    const results = jsLiteral<Result[]>(block.replace(/!0/g, 'true').replace(/!1/g, 'false'), 0);
    const setting = i === 0 ? 'Autonomous' : 'Human-in-the-loop';
    for (const overall of results.filter(r => r.category === 'overall')) {
      const { model, score, date } = overall;
      const detail = results.filter(r => r.model === model && r.category !== 'overall');
      const metrics = Object.fromEntries(detail.map(r => [r.category, r.score]));
      check(detail.length === 2 && Number.isFinite(metrics.read) && Number.isFinite(metrics.write), 'WebBench task types');
      const harness = model === 'OpenAI Operator' ? 'OpenAI Operator'
        : model === 'Skyvern 2.0' || model === 'Skyvern 2.0 on Browserbase' ? 'Skyvern' : undefined;
      rows.push({ model, score, date, setting, harness, metrics });
    }
  }
  return checked(rows, 8);
}
const board: Leaderboard = {
  benchmark: 'webbench-halluminate',
  parts: {
    read: { name: 'Read', group: 'Task type' },
    write: { name: 'Write', group: 'Task type' },
  },
  url: FEED,
  feed: FEED,
  terms: 'The public source permits automated reading under robots.txt, subject to its license and attribution requirements.',
  headline: 'WebBench reports separate success rates for the Autonomous and Copilot task sets. The Copilot runs include human assistance.',
  async fetch() { return parse(await fetchText(FEED)); },
};
export default board;
