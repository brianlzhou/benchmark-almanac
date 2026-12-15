// The project README separates the current 104-company results from the deprecated 68-company release.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

function percent(raw: string) {
  if (!/^\d+(?:\.\d+)?$/.test(raw) || Number(raw) > 100) throw new Error('Invalid JFinQA percentage');
  return Number(raw);
}
const board: Leaderboard = {
  benchmark: 'jfinqa',
  url: 'https://github.com/ajtgjmdjp/jfinqa#baseline-results',
  feed: 'https://raw.githubusercontent.com/ajtgjmdjp/jfinqa/HEAD/README.md',
  terms: 'The jfinqa project publishes its evaluation settings and baseline scores in its Apache-2.0 repository.',
  headline: 'Accuracy on all 1,000 questions after the data audit. Numerical answers allow 1% tolerance and categorical answers require an exact match.',
  costPer: 'run',
  parts: {
    numerical: { name: 'Numerical reasoning', note: '550 questions.' },
    consistency: { name: 'Consistency checking', note: '200 questions.' },
    temporal: { name: 'Temporal reasoning', note: '250 questions.' },
  },
  async fetch() {
    const readme = await fetchText(this.feed);
    const current = readme.split(/^### Baseline Results\s*$/m)[1]?.split(/^### /m)[0] ?? '';
    if (!readme.includes('**Companies** | 104 |') || !readme.includes('zero-shot, temperature=0') ||
        !current.includes('Full 1000-question run')) throw new Error('Changed JFinQA evaluation');
    const [table] = markdownTables(current);
    if (table?.[0]?.join('|') !== 'Model|Regime|Accuracy|Num|Cons|Temp|Cost (USD)') throw new Error('Missing JFinQA results');
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const row of table.slice(1)) {
      const [label, regime, accuracy, num, cons, temp, cost] = row;
      const value = accuracy?.match(/^(\d+(?:\.\d+)?)%(?: \(N=(\d+)\))?$/);
      if (!value || !label || row.length !== 7 || !/^R[01]$/.test(regime) || !/^\$\d+(?:\.\d+)?$/.test(cost)) {
        throw new Error('Unexpected JFinQA row');
      }
      // The published Gemini 2.5 Pro R1 entry covers only 977 questions.
      if (value[2] && Number(value[2]) !== 1000) continue;
      const name = label.replace(/ \(frontier\)$/, '');
      // No dated Flash release is identified. Do not resolve to the September preview.
      const model = /^gemini-2\.5-flash(?:-lite)?$/.test(name) ? name + ' (snapshot unspecified)' : name;
      const key = model + ' ' + regime;
      if (seen.has(key)) throw new Error('Duplicate JFinQA run');
      seen.add(key);
      const reason = regime === 'R0' ? 'reasoning disabled' : 'moderate reasoning';
      rows.push({ model, score: percent(value[1]), cost: Number(cost.slice(1)),
        setting: regime + ', ' + reason + ', zero-shot, temperature 0',
        metrics: { numerical: percent(num), consistency: percent(cons), temporal: percent(temp) } });
    }
    if (rows.length < 10) throw new Error('Incomplete JFinQA results');
    return rows;
  },
};
export default board;
