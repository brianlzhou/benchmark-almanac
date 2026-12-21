// Kaggle Standardized Agent Exams ranks agents that answer 16 multistep reasoning and safety questions.
// The score is the agent's best exam percentage, and the feed also reports how many exams it completed.
// This importer reads Kaggle's public TopAgents JSON endpoint.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://www.kaggle.com/experimental/sae';
const FEED = 'https://www.kaggle.com/api/v1/agentExam/TopAgents';

interface Agent {
  agentName?: string;
  model?: string;
  bestScore?: number;
  totalExams?: number;
}
interface Response { agents?: Agent[]; totalCount: number }

export function readAgentExams(data: Response): LeaderboardRow[] {
  if (!Array.isArray(data?.agents) || data.agents.length !== 25 ||
      !Number.isSafeInteger(data.totalCount) || data.totalCount < data.agents.length)
    throw new Error('Kaggle Standardized Agent Exams: expected the top 25 agents');
  const names = new Set<string>();
  return data.agents.map(agent => {
    const model = agent?.model?.trim();
    const harness = agent?.agentName?.trim();
    const score = agent?.bestScore;
    const totalExams = agent?.totalExams;
    if (!harness || !model || names.has(harness) ||
        typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 100 ||
        typeof totalExams !== 'number' || !Number.isSafeInteger(totalExams) || totalExams < 1)
      throw new Error('Kaggle Standardized Agent Exams: invalid results or duplicate agent');
    names.add(harness);
    return { model, harness, score, metrics: { totalExams }, preserveSourceNumbers: true };
  });
}

const board: Leaderboard = {
  benchmark: 'standardized-agent-exams-kaggle',
  url: PAGE,
  feed: FEED,
  terms: "Kaggle's public leaderboard endpoint. Kaggle's terms of use apply.",
  reference: ['Agent'],
  harnesses: 'system',
  headline: 'Kaggle lists 25 agents by their best exam score. When more agents tie, the names in that list can change.',
  stats: { totalExams: { name: 'Exams completed', unit: 'count', note: 'The best score comes from these exams.' } },
  async fetch() {
    return readAgentExams(await fetchJson<Response>(FEED));
  },
};
export default board;
