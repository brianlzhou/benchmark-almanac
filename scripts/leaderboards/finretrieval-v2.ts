// FinRetrieval v2 (Daloopa): paired financial data retrieval benchmark across 500 US and international queries.
// Reads the MIT-licensed Hugging Face dataset README results table (16 configurations: 8 frontier models x 2 arms)
// with exact API checkpoints documented in github.com/daloopa/finretrieval-v2/README.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://huggingface.co/datasets/daloopa/finretrieval-v2';
const FEED = 'https://huggingface.co/datasets/daloopa/finretrieval-v2/raw/main/README.md';
const QUESTIONS = 500;
const RUN_DATE = '2026-11-20';

const board: Leaderboard = {
  benchmark: 'finretrieval-v2',
  url: PAGE,
  feed: FEED,
  terms: 'Published under the MIT license on Hugging Face Datasets by Daloopa.',
  aliases: {
    'DeepSeek V4 Pro': 'deepseek-v4-pro-0813',
    'DeepSeek V4.1 Flash': 'deepseek-v4-1-flash-1017',
  },
  stats: {
    correct: { name: 'Fully correct answers', unit: 'count', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const sec = md.match(/## Results[\s\S]*?(?=\n## |$)/)?.[0];
    if (!sec) throw new Error('FinRetrieval v2 Results table not found in README');
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\|\s*([^|]+?)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|$/);
      if (!m) continue;
      const model = m[1].trim();
      if (/^model$/i.test(model) || /^-+$/.test(model)) continue;
      const mcp = Number(m[2]);
      const web = Number(m[3]);
      if (!Number.isFinite(mcp) || !Number.isFinite(web) || mcp > QUESTIONS || web > QUESTIONS) {
        throw new Error(`Unexpected FinRetrieval v2 counts for ${model}: ${m[2]}, ${m[3]}`);
      }
      rows.push({
        model,
        setting: 'MCP + web, medium reasoning',
        score: Math.round((mcp / QUESTIONS) * 10000) / 100,
        date: RUN_DATE,
        metrics: { correct: mcp },
      });
      rows.push({
        model,
        setting: 'Web only, medium reasoning',
        score: Math.round((web / QUESTIONS) * 10000) / 100,
        date: RUN_DATE,
        metrics: { correct: web },
      });
    }
    return checked(rows, 16);
  },
};

export default board;
