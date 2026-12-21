// Season totals follow a lab even if it upgrades its model. Only a sprint compares models.
// Use the published sprint fields throughout. The first sprint happens to match inception to date.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const page = 'https://defi-bench.com';
const feed = page + '/api/standings';
const seasonStart = Date.parse('2026-12-12T00:00:00Z');
const sprintLength = 14 * 86400000;
const points = [10, 6, 4, 2, 1];
const roster = new Map([
  ['glm', ['z-ai-glm-5-3', 'GLM 5.3']],
  ['qwen', ['qwen-4-max', 'Qwen 4 Max']],
  ['grok', ['grok-4-7', 'Grok 4.7']],
  ['kimi', ['kimi-k3-1-pro', 'Kimi K3.1 Pro']],
  ['gpt', ['openai-gpt-62-sol', 'GPT-6.2 Sol']],
  ['gemini', ['gemini-4-neon', 'Gemini 4 Neon']],
  ['deepseek', ['deepseek-v4-pro-0813', 'DeepSeek V4 Pro 0813']],
  ['claude', ['claude-opus-5-5', 'Claude Opus 5.5']],
]);

type Standings = {
  asOf: string;
  sprint: { n: number; start: string; end: string; final: boolean };
  unavailable: unknown[];
  baseline: { sprint: number };
  pointsBySprint: { n: number; final: boolean; points: Record<string, number> }[];
  sprintRows: {
    agentId: string; model: string; fullSprint: boolean; rank: number; sprintPoints: number;
    return: number; vsBaseline: number; maxDrawdown: number; volatility: number; sharpe: number;
    nav: number; actions: number; gasUsd: number; modelCostUsd: number;
  }[];
};

export function defiSprint(data: Standings): { rows: LeaderboardRow[]; headline: string } {
  const { sprint, asOf, sprintRows, unavailable } = data;
  const start = seasonStart + (sprint.n - 1) * sprintLength;
  const stamps = data.pointsBySprint.filter(s => s.n === sprint.n);
  if (!Number.isSafeInteger(sprint.n) || sprint.n < 1 || Date.parse(sprint.start) !== start ||
      Date.parse(sprint.end) !== start + sprintLength || typeof sprint.final !== 'boolean' ||
      !(Date.parse(asOf) >= start && (sprint.final === (Date.parse(asOf) >= start + sprintLength))) ||
      stamps.length !== 1 || stamps[0].final !== sprint.final || !Number.isFinite(data.baseline.sprint) ||
      !Array.isArray(unavailable) || unavailable.length || !Array.isArray(sprintRows) || sprintRows.length !== roster.size) {
    throw new Error('Review DeFi Bench season, sprint dates or coverage');
  }
  const seen = new Set<string>();
  const period = 'Sprint ' + sprint.n + ' from ' + sprint.start.slice(0, 10);
  const rows = sprintRows.map(r => {
    const identity = roster.get(r.agentId);
    if (!identity || identity[0] !== r.model || seen.has(r.agentId) || r.fullSprint !== true) {
      throw new Error('Review DeFi Bench roster, model upgrades or eligibility');
    }
    seen.add(r.agentId);
    // The standings split points equally between models tied for a place.
    const ahead = sprintRows.filter(other => other.return > r.return).length;
    const tied = sprintRows.filter(other => other.return === r.return).length;
    const expected = points.slice(ahead, ahead + tied).reduce((a, b) => a + b, 0) / tied;
    if (![r.return, r.vsBaseline, r.sharpe, r.maxDrawdown, r.volatility, r.nav, r.gasUsd, r.modelCostUsd, r.sprintPoints].every(Number.isFinite) ||
        !Number.isSafeInteger(r.actions) || r.actions < 0 || r.sprintPoints < 0 || r.sprintPoints > 10 ||
        stamps[0].points[r.agentId] !== r.sprintPoints || r.maxDrawdown < 0 || r.volatility < 0 ||
        Math.abs(r.return - data.baseline.sprint - r.vsBaseline) > 1e-9 ||
        r.rank !== 1 + ahead || Math.abs(r.sprintPoints - expected) > 1e-9) {
      throw new Error('Review DeFi Bench sprint units, ranks or points');
    }
    return {
      model: identity[1], harness: 'Hermes Agent', setting: period, score: r.return * 100,
      link: page + '/sprints/' + sprint.n + '#sprint', preserveScorePrecision: true as const,
      metrics: {
        sprintRank: r.rank, sprintPoints: r.sprintPoints, vsBaseline: r.vsBaseline * 100,
        drawdown: r.maxDrawdown * 100, volatility: r.volatility * 100, sharpe: r.sharpe,
        nav: r.nav, actions: r.actions, gasUsd: r.gasUsd, modelCostUsd: r.modelCostUsd,
      },
    };
  });
  const status = sprint.final ? 'final' : 'provisional';
  const headline = period + ' ranks models by gross return. Sprint points are ' + status + ' as of ' + asOf.slice(0, 10) + '.';
  return { rows, headline };
}

const board: Leaderboard = {
  benchmark: 'defi-bench-season-2',
  url: page + '/sprints',
  feed,
  terms: 'Dialectic publishes aggregate standings and links the endpoint in its submission. Robots.txt allows this path. The board lists no reuse license.',
  reference: ['Hermes Agent'],
  headlineFromFeed: true,
  stats: {
    sprintRank: { name: 'Sprint rank', unit: 'count', better: 'lower' },
    sprintPoints: { name: 'Sprint points', unit: 'score', better: 'higher' },
    vsBaseline: { name: 'Return above passive yield', unit: '%', better: 'higher', note: 'Percentage points relative to lending USDC on Aave.' },
    drawdown: { name: 'Maximum drawdown', unit: '%', better: 'lower' },
    volatility: { name: 'Annualized volatility', unit: '%' },
    sharpe: { name: 'Sharpe ratio', unit: 'score', better: 'higher' },
    nav: { name: 'Portfolio value', unit: 'usd' },
    actions: { name: 'Onchain actions', unit: 'count' },
    gasUsd: { name: 'Gas fees', unit: 'usd' },
    modelCostUsd: { name: 'Model cost', unit: 'usd' },
  },
  exactMetrics: ['vsBaseline', 'drawdown', 'volatility', 'sharpe', 'nav', 'gasUsd', 'modelCostUsd'],
  async fetch() {
    const { rows, headline } = defiSprint(await fetchJson<Standings>(feed));
    board.headline = headline;
    return rows;
  },
};
export default board;
