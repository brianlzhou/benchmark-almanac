// Zhang et al. Tables 3 and 5. Each score spans all 101 tasks.
// Use the printed changes. Subtraction of the displayed, rounded scores can differ.
// The usage column belongs to the full ReAct run, before any feature is removed.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { guardSnapshot } from '../lib/boards/pb2-ax11-tables.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';

// A change in the published protocol can alter the meaning of unchanged scores.
function checkProtocol(html: string) {
  if (!html.includes('arXiv:2401.07339v2 [')) throw new Error('Changed paper edition');
  const anchors = [
    ['figure', 'S5.T2', '9730c61a4c677d769758083d9fc86ba8319729016021245a94ec66efe1b41018'],
    ['p', 'S5.SS1.SSS0.Px1.p2.1', '2df28d83863453e8ef425fd5b4f4fbf274d094fe175ee2711281c8be58778351'],
    ['p', 'S5.SS1.SSS0.Px3.p1.1', '92e9b1a6822417577b3ba5570712ee6ee613a8328b23a04e85a7a53467c3e74e'],
    ['p', 'S5.SS4.p1.1', 'e8c434d1a809cbba18b90a68444a646755fff212b56134b499fa8212a7a2d117'],
  ];
  for (const [tag, id, digest] of anchors) {
    const start = '<' + tag + ' id="' + id + '"';
    const close = '</' + tag + '>';
    const pos = html.indexOf(start);
    const end = html.indexOf(close, pos);
    if (
      pos < 0 ||
      end < 0 ||
      pos !== html.lastIndexOf(start) ||
      createHash('sha256')
        .update(html.slice(pos, end + close.length))
        .digest('hex') !== digest
    )
      throw new Error('Changed evaluation protocol at ' + id);
  }
}

const feed = 'https://arxiv.org/html/2401.07339';
const usage = ['search', 'documentation', 'navigation', 'format', 'interpreter'];
const count = (name: string) => ({
  name,
  unit: 'count',
  note: 'Average uses per task with GPT-3.5-turbo and the full ReAct strategy.',
});
function change(cell: string, arrow: '↑' | '↓') {
  const match = /^(\d+\.\d+) \( ([↑↓]) (\d+\.\d+) \)$/.exec(cell);
  if (!match || match[2] !== arrow) throw new Error('Expected a printed score and change');
  return { score: numberCell(match[1]), delta: numberCell(match[3]) * (arrow === '↑' ? 1 : -1) };
}
const board: Leaderboard = {
  benchmark: 'codeagentbench',
  static: 'paper',
  url: feed + '#S5.T3',
  feed,
  terms: 'Zhang et al., Tables 3 and 5. See https://arxiv.org/abs/2401.07339 for the paper and license.',
  headline:
    'Pass@1 (%) across 101 CodeAgentBench tasks in five projects. Table 3 compares each strategy with NoAgent. Table 5 removes one tool per run from GPT-3.5-turbo with ReAct.',
  reference: ['NoAgent'],
  harnesses: 'system',
  stats: {
    reportedGain: { name: 'Change from NoAgent (percentage points)', unit: 'score', better: 'higher' },
    vsReAct: { name: 'Change from full ReAct (percentage points)', unit: 'score', better: 'higher' },
    search: count('Website Search uses'),
    documentation: count('Documentation Reading uses'),
    navigation: count('Code Symbol Navigation uses'),
    format: count('Format Check uses'),
    interpreter: count('Code Interpreter uses'),
  },
  async fetch() {
    const html = await paperHtml(feed);
    checkProtocol(html);
    const tables = publishedTables(html);
    function table(anchor: string, digest: string, figure: string) {
      const hits = tables.filter((t) => t.anchor === anchor);
      if (hits.length !== 1 || hits[0].digest !== digest || hits[0].figureDigest !== figure)
        throw new Error('Missing or changed CodeAgentBench table ' + anchor);
      return hits[0].rows;
    }
    const main = table('S5.T3', '9c84515381613e76a787', '8364a5f1ef7a36266405');
    const ablations = table('S5.T5', '13a1d6f0ccfdbe3b669e', '6a10936d6cbc0a836f6a');
    if (
      main[3][0] !== 'GPT-3.5-turbo' ||
      ablations[1][0] !== 'GPT-3.5-ReAct' ||
      change(main[3][4], '↑').score !== numberCell(ablations[1][2]) ||
      main[3][2] !== ablations[7][2]
    )
      throw new Error('CodeAgentBench baseline mismatch');
    const result: LeaderboardRow[] = [];
    for (const index of [2, 3, 4, 5, 7, 8, 9, 10, 11]) {
      const r = main[index];
      const size = r[1] === '-' ? {} : { params: numberCell(r[1].replace(/B$/, '')) };
      const base = { model: guardSnapshot(r[0]), ...size, open: index > 6 };
      result.push({ ...base, score: numberCell(r[2]), harness: main[0][2] });
      for (const col of [3, 4, 5, 6]) {
        if (r[col] === '-') continue;
        const strategy = { ...base, harness: 'CodeAgent ' + main[0][col] };
        if (index === 11) {
          result.push({ ...strategy, score: numberCell(r[col]) });
          continue;
        }
        const { score, delta } = change(r[col], '↑');
        const metrics: Record<string, number> = { reportedGain: delta };
        if (index === 3 && col === 4) {
          usage.forEach((key, i) => {
            metrics[key] = numberCell(ablations[2 + i][1]);
          });
        }
        result.push({ ...strategy, score, metrics });
      }
    }
    for (const row of ablations.slice(2, 7)) {
      const { score, delta } = change(row[2], '↓');
      result.push({
        model: guardSnapshot(main[3][0]),
        open: false,
        harness: 'CodeAgent ReAct',
        setting: 'Without ' + row[0],
        score,
        metrics: { vsReAct: delta },
      });
    }
    if (result.length !== 43) throw new Error('Expected 38 comparisons and five ablations');
    return result;
  },
};
export default board;
