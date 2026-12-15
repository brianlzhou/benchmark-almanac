// Harbor publishes full results for both sides of each adapter comparison.
// Neither the separate Python and Java scores nor the 40 algorithms alone
// can stand in for the published result on all 80 tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const feed = 'https://raw.githubusercontent.com/laude-institute/harbor/main/adapters/quixbugs/README.md';
const original = 'https://raw.githubusercontent.com/Hangzhi/QuixBugs-bench/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'quixbugs', feed, host:'Harbor', harnesses:'system',
  url:'https://github.com/laude-institute/harbor/tree/main/adapters/quixbugs#comparison-with-original-benchmark-parity',
  terms: 'The Harbor project publishes both parity tables and links the public QuixBugs-bench breakdown for the original run.',
  headline:'Resolved rate across the 40 Python and 40 Java programs. Repairs must pass all tests and change exactly one line.',
  aliases:{'claude-3-7-sonnet-20250219':'claude-3-7-sonnet','gpt-5-mini-2025-08-07':'gpt-5-mini'},
  parts:{python:{name:'Python',group:'Language'},java:{name:'Java',group:'Language'}},
  stats:{
    spread:{name:'Reported ±', unit:'%', note:'The parity table gives a spread in percentage points without naming the interval type.'},
    pythonSpread:{name:'Python ±',unit:'%'}, javaSpread:{name:'Java ±',unit:'%'},
  },
  async fetch() {
    const doc = await fetchText(feed);
    if (!doc.includes('40 Python + 40 Java') || !doc.includes('Exactly one line must be changed') ||
        !doc.includes('All test cases must pass') || !doc.includes('github.com/Hangzhi/QuixBugs-bench')) {
      throw new Error('Review QuixBugs protocol');
    }
    const tables = markdownTables(doc.split('## Comparison with Original Benchmark (Parity)')[1]?.split('### Steps to Reproduce')[0] ?? '');
    const labels = [['Original Benchmark','TB Adapter'],['TB Adapter','Harbor Adapter']];
    const rows: LeaderboardRow[] = [];
    if (tables.length !== 2) throw new Error('Review QuixBugs parity comparisons');
    for (const [j,t] of tables.entries()) {
      const [head,r] = t;
      if (head.join('|') !== 'Agent|Model|Metric|Number of Runs|Dataset Size|' + labels[j].map(s => s + ' Performance').join('|') ||
          t.length !== 2 || r.length !== 7 || r[2] !== 'Resolved Rate (%)' || !/^\d+$/.test(r[3]) ||
          r[4] !== '80 tasks (100% of full set)') throw new Error('Changed QuixBugs parity table');
      for (const [i,label] of labels[j].entries()) {
        const values = r[5+i].match(/^(\d+\.\d+) ± (\d+\.\d+)$/);
        if (!values || +values[1] > 100 || !r[0] || !r[1]) throw new Error('Invalid QuixBugs parity result');
        rows.push({model:r[1],harness:r[0],setting:label === 'TB Adapter' ? 'Terminal-Bench adapter' : label,
          trials:+r[3],score:+values[1],metrics:{spread:+values[2]}});
      }
    }
    const fork = await fetchText(original);
    const scores = [...fork.matchAll(/\*\*(Python|Java):\*\* Claude Code achieved \*\*([\d.]+) ± ([\d.]+)% success rate/g)];
    if (scores.length !== 2 || scores[0][1] !== 'Python' || scores[1][1] !== 'Java' || !fork.includes('Run1 - Run5') ||
        rows[0].model !== 'claude-3-7-sonnet-20250219' || rows[0].harness !== 'claude-code@1.0.98' ||
        rows[0].trials !== 5 || (+scores[0][2] + +scores[1][2]) / 2 !== rows[0].score) {
      throw new Error('Review QuixBugs original-run language results');
    }
    rows[0].link = 'https://github.com/Hangzhi/QuixBugs-bench#llm-agent-benchmark';
    Object.assign(rows[0].metrics!, {python:+scores[0][2],pythonSpread:+scores[0][3],java:+scores[1][2],javaSpread:+scores[1][3]});
    return rows;
  },
};
export default board;
