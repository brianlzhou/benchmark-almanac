// SuperCLUE-OPT reads the original May 2023 objective results table from the makers' archived README.
// The headline is the table's overall accuracy, with the three objective pillars kept as parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://raw.githubusercontent.com/CLUEbenchmark/SuperCLUE/main/README_2305.md';

const board: Leaderboard = {
  benchmark: 'superclue-opt',
  url: 'https://github.com/CLUEbenchmark/SuperCLUE/blob/main/README_2305.md',
  feed: FEED,
  static: 'paper',
  terms: 'The SuperCLUE repository publishes this public results table. Results are credited to the CLUE benchmark team.',
  parts: {
    basic: 'Basic abilities',
    chinese: 'Chinese characteristics',
    academic: 'Academic and professional knowledge',
  },
  aliases: {
    'GPT-4': 'gpt-4-mar-2023',
    'GPT-3.5-turbo': 'gpt-3-5-turbo-mar-2023',
    'Claude': 'claude-1-3',
    'ChatGLM-6B': 'chatglm-6b',
    'Vicuna-13B': 'vicuna-13b-v1-1',
    'RWKV-Raven-7B': 'rwkv-raven-7b',
    'MiniMax-abab5': 'minimax-abab5',
    'BELLE-13B': 'belle-13b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = markdownTables(await fetchText(FEED));
    const table = tables.find((t) => t[0]?.some((c) => /总分|Overall|平均/.test(c)) && t[0]?.some((c) => /基础能力|Basic/.test(c)));
    if (!table) throw new Error('SuperCLUE-OPT results table missing');
    const head = table[0].map((x) => x.replace(/\[[^\]]*\]\([^)]*\)/g, '').trim());
    const index = (pattern: RegExp) => head.findIndex((x) => pattern.test(x));
    const overall = index(/总分|平均|Overall/);
    const basic = index(/基础能力|Basic/);
    const chinese = index(/中文特性|Chinese/);
    const academic = index(/学术.*专业|Academic/);
    if ([overall, basic, chinese, academic].some((i) => i < 0)) throw new Error('SuperCLUE-OPT columns changed');
    const rows: LeaderboardRow[] = [];
    for (const cells of table.slice(1)) {
      const model = (cells[0] ?? '').replace(/<[^>]+>/g, '').replace(/\[[^\]]*\]\([^)]*\)/g, '').trim();
      const score = num(cells[overall]);
      if (!model || score === undefined || /^(?:人类|human)$/i.test(model)) continue;
      const metrics: Record<string, number> = {};
      for (const [i, key] of [[basic, 'basic'], [chinese, 'chinese'], [academic, 'academic']] as const) {
        const value = num(cells[i]);
        if (value !== undefined) metrics[key] = value;
      }
      rows.push({ model, score, metrics, date: '2023-05-31' });
    }
    if (rows.length < 8) throw new Error(`Only ${rows.length} SuperCLUE-OPT rows`);
    return rows;
  },
};

export default board;
