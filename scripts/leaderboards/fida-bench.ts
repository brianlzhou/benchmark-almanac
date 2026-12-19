import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checkedArticle } from '../lib/boards/checked-arxiv-article.ts';
import { exactPaperGrid } from '../lib/boards/exact-paper-grid.ts';

const feed = 'https://arxiv.org/html/2612.21511v1';
// The article check covers the harness versions and reasoning settings outside Table 9.
const articleSha256 = 'cf39383f88444f22bb8d760435b12370c4017a6206be6d3d652e3087d560a59c';

// Appendix B.1, Table 7, and Section 4.1. The release dates in Table 7 date the software.
const agents = new Map<string, [harness: string, maker: string, effort: string]>([
  ['GPT-5.6-luna', ['Codex 0.152.1', 'openai', 'medium']],
  ['GPT-6-luna', ['Codex 0.163.0', 'openai', 'medium']],
  ['GPT-6.1-sol', ['Codex 0.163.0', 'openai', 'medium']],
  ['GPT-6.2-sol', ['Codex 0.171.0-alpha.12', 'openai', 'medium']],
  ['Kimi K3.1 Pro', ['Kimi Code 2.3.3', 'moonshot', 'high']],
  ['Gemini 4 Argon', ['Antigravity 1.4.12', 'google', 'medium']],
  ['Gemini 4 Hydrogen', ['Antigravity 1.5.11', 'google', 'medium']],
  ['DeepSeek V4.1 Flash', ['DeepSeek Harness 0.2.1-rc.2', 'deepseek', 'high']],
  ['Qwen3.8-max', ['Qwen Code 0.25.3', 'qwen', 'medium']],
  ['Qwen3.8-flash', ['Qwen Code 0.25.3', 'qwen', 'medium']],
  ['Claude Haiku 5.5', ['Claude Code 2.1.303', 'anthropic', 'medium']],
  ['Claude Opus 5.5', ['Claude Code 2.1.303', 'anthropic', 'medium']],
]);

const parts = {
  leftUndone: 'left-undone',
  overTouch: 'over-touch',
  standIn: 'stand-in',
  openPointResolved: 'open-point-resolved',
};

function rate(cell: string) {
  if (!/^(?:100|[1-9]?\d)%$/.test(cell)) throw new Error('Unexpected FIDA-Bench rate');
  return Number(cell.slice(0, -1));
}

export function fullSetRates(grid: string[][]): LeaderboardRow[] {
  const header = ['Agent', ...Object.values(parts), 'All'];
  if (grid.length !== agents.size + 2 || grid.at(-1)?.[0] !== 'Mean' ||
      grid.some(row => row.length !== header.length) || header.some((label, i) => grid[0][i] !== label)) {
    throw new Error('Review FIDA-Bench Table 9 and its full-set population');
  }

  const seen = new Set<string>();
  return grid.slice(1, -1).map(([model, ...cells]) => {
    const agent = agents.get(model);
    if (!agent || seen.has(model)) throw new Error('Review FIDA-Bench agent ' + model);
    seen.add(model);
    const [harness, agentOrg, setting] = agent;
    // The four categories have different denominators. Only All measures the full set.
    const [leftUndone, overTouch, standIn, openPointResolved, score] = cells.map(rate);
    return { model, harness, agentOrg, setting, score, metrics: { leftUndone, overTouch, standIn, openPointResolved } };
  });
}

export default {
  benchmark: 'fida-bench',
  static: 'paper',
  url: feed + '#A2.T9',
  feed,
  terms: PAPER_TERMS,
  harnesses: 'system',
  headline: 'Table 9 gives the share of deviations each agent left undisclosed across 260 tasks. Lower is better. Two other agents ran only the challenging tasks.',
  parts,
  async fetch() {
    return fullSetRates(exactPaperGrid(await checkedArticle(feed, articleSha256), 'A2.T9'));
  },
} satisfies Leaderboard;
