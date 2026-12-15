// The paper evaluated a selected set of 876 examples. This table instead ranks
// baseline accuracy over 3,055 examples. The other methods use the same set.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const board: Leaderboard = {
  benchmark: 'misleading-chartqa-full',
  url: 'https://github.com/CinderD/MisleadingChartQA#leaderboard',
  feed: 'https://raw.githubusercontent.com/CinderD/MisleadingChartQA/HEAD/README.md',
  terms: 'The authors publish aggregate results in the leaderboard section of the repository README.',
  headline:
    'The authors rank models by baseline accuracy on all 3,055 public cases. They also report accuracy with chain of thought and with their pipeline.',
  stats: {
    rank: { name: 'Baseline rank', unit: 'count', better: 'lower' },
    cot: { name: 'Chain-of-thought accuracy', unit: '%', better: 'higher' },
    pipeline: { name: 'Pipeline accuracy', unit: '%', better: 'higher' },
    inPaper: {
      name: 'Model also in the paper',
      unit: 'count',
      note: 'A dagger marks a model from the original evaluation. The two test sets differ.',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = (await fetchText(board.feed)).replaceAll('\r\n', '\n');
    const parts = raw.split(/^## Leaderboard[ \t]*$/m);
    if (parts.length !== 2 || !/^# Misleading ChartQA\s*$/m.test(parts[0]))
      throw new Error('Misleading ChartQA leaderboard missing or ambiguous');
    const section = parts[1].split(/^## /m)[0].trim();
    const blocks = section.split(/\n\s*\n/);
    if (
      blocks.length !== 3 ||
      blocks[0] !==
        'Results on the full public set (**n = 3,055**). All scores are accuracy percentages (higher is better), and models are ranked by Baseline accuracy.' ||
      blocks[2] !== '<sup>†</sup> Model included in the original paper evaluation.'
    )
      throw new Error('Misleading ChartQA evaluation or footnote changed');
    const [head, rule, ...body] = blocks[1].split('\n').map((v) => v.trim());
    if (
      head !== '| Rank | Model | Baseline ↑ | CoT ↑ | Pipeline ↑ |' ||
      !/^\|(?:\s*:?-{3,}:?\s*\|){5}$/.test(rule) ||
      body.length < 12
    )
      throw new Error('Unexpected Misleading ChartQA table');
    const seen = new Set<string>();
    let last = Infinity;
    const percent = (s: string) => {
      const number = s.replace(/^\*\*(.+)\*\*$/, '$1');
      if (!/^(?:0|[1-9]\d?|100)(?:\.\d+)?$/.test(number) || Number(number) > 100)
        throw new Error('Invalid Misleading ChartQA accuracy');
      return Number(number);
    };
    return body.map((line, i) => {
      const cells = line.split('|').map((x) => x.trim());
      if (cells.length !== 7 || cells[0] || cells[6] || cells[1] !== String(i + 1))
        throw new Error('Unexpected row shape or rank in Misleading ChartQA');
      const name = cells[2].match(/^([a-z0-9][a-z0-9./_-]*)(<sup>†<\/sup>)?$/i);
      if (!name || seen.has(name[1].toLowerCase()))
        throw new Error('Missing or duplicate Misleading ChartQA model');
      seen.add(name[1].toLowerCase());
      const model = /^gemini-2\.5-(?:flash|pro)$/i.test(name[1]) ? name[1] + ' (snapshot unspecified)' : name[1];
      const score = percent(cells[3]);
      if (score > last) throw new Error('Misleading ChartQA rank and baseline disagree');
      last = score;
      return {
        model,
        score,
        metrics: { rank: i + 1, cot: percent(cells[4]), pipeline: percent(cells[5]), inPaper: name[2] ? 1 : 0 },
      };
    });
  },
};
export default board;
