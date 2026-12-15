import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { mdTables } from './big-bench-extra-hard.ts';
import { hunyuanResults } from '../lib/boards/hunyuan-a13b.ts';

const FEED = 'https://raw.githubusercontent.com/Tencent-Hunyuan/Hunyuan-A13B/main/README.md';

const board: Leaderboard = {
  benchmark: 'complexnlu-tencent',
  url: 'https://github.com/Tencent-Hunyuan/Hunyuan-A13B#readme',
  feed: FEED,
  terms: 'Tencent publishes this comparison and its Hunyuan-A13B technical report on GitHub.',
  headline: 'The README reports slow thinking. Table 3 identifies the model versions. Table 4 gives the additional fast-thinking result for Hunyuan-A13B.',
  // Table 3 gives the exact Deepseek-R1-0120 label for the README’s abbreviated name.
  aliases: {
    'OpenAI-o1-1217': 'o1',
    'DeepSeek R1': 'deepseek-r1',
    'Qwen3-A22B': 'qwen3-235b-a22b',
    'Hunyuan-A13B-Instruct': 'hunyuan-a13b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = mdTables(await fetchText(FEED)).filter(t => t.rows.some(r => r[1] === 'ComplexNLU Word-Task'));
    const [table] = tables;
    if (tables.length !== 1 || table.head.slice(2).join('|') !== 'OpenAI-o1-1217|DeepSeek R1|Qwen3-A22B|Hunyuan-A13B-Instruct')
      throw new Error('Review the ComplexNLU model versions');
    const paired = table.rows.filter(r => r[1] === 'ComplexNLU Word-Task');
    if (paired.length !== 1 || paired[0].slice(2).join('|') !== '64.7 67.1|64.5 76.3|59.8 56.4|61.2 62.9')
      throw new Error('The ComplexNLU and Word-Task pairs differ from Table 3');
    const [slow, fast] = await hunyuanResults('ComplexNLU');
    const rows = table.head.slice(2).map((model, i) => ({
      model, score: Number(paired[0][i + 2].split(' ')[0]), setting: 'Slow thinking',
    }));
    if (rows[3].score !== slow.score) throw new Error('Review the ComplexNLU report and README');
    return [...rows, fast];
  },
};

export default board;
