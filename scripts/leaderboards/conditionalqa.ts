// The rightmost column covers all 804 test questions. The similarly named
// left block covers only conditional questions. The leading number is the
// row's display index, not a model score or an ascending rank.
// The extra two breakdowns come from Sun et al., ACL 2022, Table 2 (CC BY 4.0).
import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { parseHumanDate } from '../lib/boards/lb-sa-html-util.ts';

const url = 'https://haitian-sun.github.io/conditionalqa/';
const paper = new Map<string, number[]>([
  ['ETC-pipeline', [63.1, 63.1, 47.5, 47.5, 8.9, 17.3, 6.9, 14.6, 39.4, 41.8, 2.5, 3.4, 35.6, 39.8, 26.9, 30.8]],
  ['DocHopper', [64.9, 64.9, 49.1, 49.1, 17.8, 26.7, 15.5, 23.6, 42, 46.4, 3.1, 3.8, 40.6, 45.2, 31.9, 36]],
  ['FiD', [64.2, 64.2, 48, 48, 25.2, 37.8, 22.5, 33.4, 45.2, 49.7, 4.7, 5.8, 44.4, 50.8, 35, 40.6]],
]);
const splits = ['yesNo', 'extractive', 'conditional', 'all'];
const names = ['Yes or no', 'Extractive', 'Conditional', 'All'];
const columns = ['AnswerEM', 'AnswerF1', 'ConditionsEM', 'ConditionsF1'];
const stats: Record<string, BoardStat> = {};
for (const [i, split] of splits.entries()) {
  for (const [j, end] of ['Answer EM', 'Answer F1', 'EM with conditions'].entries()) {
    stats[split + columns[j]] = { name: names[i] + ' questions · ' + end, unit: '%', better: 'higher' };
  }
}
export function conditionalRows(html: string): LeaderboardRow[] {
  const found = tables(html.replace(/<!--[\s\S]*?-->/g, ''));
  const labels = [
    '|Model|Code|Conditional Questions|All Questions',
    'Answers|w. conditions|Answers|w. conditions',
    'EM|F1|EM|F1|EM|F1|EM|F1',
  ];
  if (
    found.length !== 1 ||
    found[0].filter((r) => r.length).length < 8 ||
    labels.some((s, i) => found[0][i].map((c) => c.text.replace('F 1', 'F1')).join('|') !== s)
  )
    throw Error('ConditionalQA columns changed');
  const seen = new Set<string>();
  return found[0]
    .slice(3)
    .filter((r) => r.length)
    .map((r) => {
      if (r.length !== 11) throw Error('Incomplete ConditionalQA row');
      const date = parseHumanDate(text(r[0].html.split(/<br\s*\/?>/i)[1] ?? ''));
      const model = text(r[1].html.split(/<br\s*\/?>/i)[0]);
      if (!date || !model || seen.has(model)) throw Error('Missing date or invalid ConditionalQA model');
      seen.add(model);
      const cells = r.slice(3).map((c) => {
        if (!/^\d+(?:\.\d+)?$/.test(c.text) || Number(c.text) > 100) throw Error('Invalid ConditionalQA rate');
        return Number(c.text);
      });
      const old = paper.get(model);
      const values = old && cells.every((n, i) => n === old[8 + i]) ? old : cells;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < values.length - 1; i++)
        metrics[splits[Math.floor((16 - values.length + i) / 4)] + columns[i % 4]] = values[i];
      return { model, date, score: cells[7], metrics };
    });
}
const board: Leaderboard = {
  benchmark: 'conditionalqa',
  url,
  feed: url,
  terms:
    'The authors publish a public leaderboard. Additional results come from Sun et al., ACL 2022, Table 2 (CC BY 4.0).',
  headline:
    'We use the F1 score with conditions over all test questions. The evaluation rewards finding the answer and the passages that make it apply.',
  parts: {
    yesNoConditionsF1: 'Yes or no',
    extractiveConditionsF1: 'Extractive',
    conditionalConditionsF1: 'Conditional questions',
  },
  stats,
  async fetch() {
    return conditionalRows(await fetchText(url));
  },
};
export default board;
