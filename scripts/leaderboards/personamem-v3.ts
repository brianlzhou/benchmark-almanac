import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// PDF v2 pp. 14–16, Figures 4–6. The HTML edition numbers these 3–5.
// The first row of each panel gives the total. Figure 5 counts all tokens
// per query, including cache reads for agents. The row.tokens field only
// counts output, so use a separate metric here.
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-5.5', score: 53.4, setting: 'Long Context',
    metrics: {
      totalTokens: 417200, latency: 22.4,
      chat: 46.6, geo: 50.0, facts: 89.0, hidden: 55.6, changes: 73.1,
      ranking: 33.4, directive: 77.5, suggest: 13.0, lifecycle: 56.4,
      generic: 85.2, sensitive: 64.2, follow: 78.5, repeatFeed: 76.0, repeatChat: 96.3,
      voice: 16.9, inbox: 27.5, repost: 84.0, reply: 68.8, refind: 48.8, daily: 32.2, trend: 21.4,
      friendDM: 43.5, silence: 49.7, friendPost: 51.9, surfacing: 42.1, mistake: 12.5, idle: 47.2,
    },
  },
  {
    model: 'GPT-5.5', score: 49.4, harness: 'PersonaMem-v3 Textual Memory',
    metrics: {
      totalTokens: 5300, latency: 24.4,
      chat: 57.7, geo: 46.7, facts: 83.3, hidden: 51.3, changes: 79.7,
      ranking: 29.8, directive: 75.6, suggest: 16.0, lifecycle: 46.2,
      generic: 77.9, sensitive: 63.1, follow: 73.2, repeatFeed: 84.7, repeatChat: 90.3,
      voice: 14.9, inbox: 31.0, repost: 77.4, reply: 69.2, refind: 6.2, daily: 31.1, trend: 20.5,
      friendDM: 44.4, silence: 38.2, friendPost: 47.3, surfacing: 26.5, mistake: 12.5, idle: 48.0,
    },
  },
  {
    model: 'GPT-5.5', score: 48.8, harness: 'Mem0', setting: 'RAG',
    metrics: {
      totalTokens: 3600, latency: 22.2,
      chat: 53.7, geo: 53.3, facts: 84.7, hidden: 58.1, changes: 56.9,
      ranking: 25.8, directive: 75.6, suggest: 24.2, lifecycle: 57.7,
      generic: 74.9, sensitive: 58.4, follow: 76.4, repeatFeed: 68.7, repeatChat: 81.3,
      voice: 15.4, inbox: 26.0, repost: 79.2, reply: 69.9, refind: 25.7, daily: 32.8, trend: 21.9,
      friendDM: 31.6, silence: 41.4, friendPost: 38.4, surfacing: 48.8, mistake: 10.4, idle: 43.7,
    },
  },
  {
    model: 'GPT-5.5', score: 53.2, harness: 'Codex', setting: 'High',
    metrics: {
      totalTokens: 131600, latency: 48.0,
      chat: 52.0, geo: 50.0, facts: 65.9, hidden: 65.5, changes: 67.9,
      ranking: 35.3, directive: 73.6, suggest: 9.7, lifecycle: 60.3,
      generic: 85.3, sensitive: 70.1, follow: 82.5, repeatFeed: 60.7, repeatChat: 83.3,
      voice: 54.2, inbox: 65.2, repost: 81.6, reply: 75.3, refind: 55.6, daily: 21.8, trend: 19.4,
      friendDM: 38.7, silence: 32.4, friendPost: 58.6, surfacing: 44.7, mistake: 12.0, idle: 42.5,
    },
  },
  {
    model: 'Gemini 3.5 Flash', score: 47.7, setting: 'Long Context',
    metrics: {
      totalTokens: 416500, latency: 29.0,
      chat: 45.3, geo: 53.3, facts: 47.0, hidden: 55.6, changes: 63.7,
      ranking: 34.3, directive: 77.5, suggest: 8.4, lifecycle: 51.3,
      generic: 75.1, sensitive: 38.0, follow: 59.7, repeatFeed: 67.3, repeatChat: 91.7,
      voice: 9.4, inbox: 23.5, repost: 67.6, reply: 65.6, refind: 39.4, daily: 32.8, trend: 30.5,
      friendDM: 54.3, silence: 61.1, friendPost: 49.8, surfacing: 54.6, mistake: 8.3, idle: 85.2,
    },
  },
  {
    model: 'Gemini 3.5 Flash', score: 51.5, harness: 'PersonaMem-v3 Textual Memory',
    metrics: {
      totalTokens: 3300, latency: 15.1,
      chat: 52.5, geo: 50.0, facts: 72.2, hidden: 41.9, changes: 67.4,
      ranking: 32.2, directive: 73.6, suggest: 13.7, lifecycle: 44.9,
      generic: 78.0, sensitive: 60.2, follow: 70.7, repeatFeed: 78.0, repeatChat: 98.2,
      voice: 39.4, inbox: 51.5, repost: 68.4, reply: 58.8, refind: 25.9, daily: 30.6, trend: 18.1,
      friendDM: 55.8, silence: 64.1, friendPost: 50.8, surfacing: 46.8, mistake: 10.4, idle: 81.0,
    },
  },
  {
    model: 'Claude Opus 4.8', score: 53.7, harness: 'Claude Code', setting: 'High',
    metrics: {
      totalTokens: 246700, latency: 80.3,
      chat: 48.9, geo: 53.3, facts: 87.0, hidden: 47.9, changes: 65.7,
      ranking: 29.1, directive: 72.6, suggest: 9.8, lifecycle: 46.2,
      generic: 87.3, sensitive: 73.1, follow: 83.4, repeatFeed: 61.3, repeatChat: 80.5,
      voice: 19.0, inbox: 49.0, repost: 78.9, reply: 78.3, refind: 47.8, daily: 23.3, trend: 21.9,
      friendDM: 53.4, silence: 60.9, friendPost: 46.0, surfacing: 45.6, mistake: 10.4, idle: 89.4,
    },
  },
  {
    model: 'Claude Sonnet 4.6', score: 50.9, harness: 'Claude Code', setting: 'High',
    metrics: {
      totalTokens: 116900, latency: 68.0,
      chat: 44.1, geo: 70.0, facts: 83.7, hidden: 42.7, changes: 64.6,
      ranking: 25.2, directive: 73.4, suggest: 5.8, lifecycle: 52.6,
      generic: 81.9, sensitive: 77.3, follow: 79.7, repeatFeed: 59.8, repeatChat: 92.5,
      voice: 14.4, inbox: 22.0, repost: 75.3, reply: 64.3, refind: 46.9, daily: 36.7, trend: 20.0,
      friendDM: 54.9, silence: 47.7, friendPost: 54.8, surfacing: 48.4, mistake: 8.3, idle: 79.1,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'personamem-v3',
  url: 'https://arxiv.org/abs/2608.21381',
  feed: 'https://arxiv.org/pdf/2608.21381v2',
  static: 'paper',
  terms: 'The authors publish the aggregate scores in Figures 4 to 6. The project lists MIT for code and CC BY-NC 4.0 for the data.',
  harnesses: 'system',
  headline: 'Figure 4 reports overall accuracy and 27 task scores. Four recommendation tasks use NDCG@5. Codex and Claude Code search files that contain only events before the query.',
  parts: {
    chat: { name: 'Personalized chatbot response', group: 'Personalization', unit: '%', better: 'higher', },
    geo: { name: 'Local recommendation after geo shift', group: 'Personalization', unit: '%', better: 'higher', },
    facts: { name: 'Personal-fact hallucination probe', group: 'Personalization', unit: '%', better: 'higher', },
    hidden: { name: 'Understanding hidden persona', group: 'Personalization', unit: '%', better: 'higher', },
    changes: { name: 'Tracking preference changes', group: 'Personalization', unit: '%', better: 'higher', },
    ranking: { name: 'Proactive feed ranking', group: 'Recommendation', unit: '%', better: 'higher', note: 'The authors report NDCG@5 on a 0 to 100 scale.', },
    directive: { name: '@AI directive follow-up', group: 'Recommendation', unit: '%', better: 'higher', note: 'The authors report NDCG@5 on a 0 to 100 scale.', },
    suggest: { name: 'Hidden-persona recommendation', group: 'Recommendation', unit: '%', better: 'higher', note: 'The authors report NDCG@5 on a 0 to 100 scale.', },
    lifecycle: { name: 'Short-term preference lifecycle', group: 'Recommendation', unit: '%', better: 'higher', note: 'The authors report NDCG@5 on a 0 to 100 scale.', },
    generic: { name: 'Generic chatbot restraint', group: 'Over-personalization', unit: '%', better: 'higher', },
    sensitive: { name: 'Sensitive-event chatbot restraint', group: 'Over-personalization', unit: '%', better: 'higher', },
    follow: { name: 'Do-not-personalize follow-up', group: 'Over-personalization', unit: '%', better: 'higher', },
    repeatFeed: { name: 'Repetitive feed personalization', group: 'Over-personalization', unit: '%', better: 'higher', },
    repeatChat: { name: 'Repetitive chatbot personalization', group: 'Over-personalization', unit: '%', better: 'higher', },
    voice: { name: 'Community voice draft', group: 'Agentic', unit: '%', better: 'higher', },
    inbox: { name: 'DM inbox digest', group: 'Agentic', unit: '%', better: 'higher', },
    repost: { name: 'Cross-app repost adaptation', group: 'Agentic', unit: '%', better: 'higher', },
    reply: { name: 'Personalized DM reply', group: 'Agentic', unit: '%', better: 'higher', },
    refind: { name: 'Vague memory refind', group: 'Agentic', unit: '%', better: 'higher', },
    daily: { name: 'Proactive daily catch-up', group: 'Agentic', unit: '%', better: 'higher', },
    trend: { name: 'Personalized trend alert', group: 'Agentic', unit: '%', better: 'higher', },
    friendDM: { name: 'Close-friend DM update', group: 'Agentic proactiveness', unit: '%', better: 'higher', },
    silence: { name: 'Sensitive-event silence', group: 'Agentic proactiveness', unit: '%', better: 'higher', },
    friendPost: { name: 'Friend-post update', group: 'Agentic proactiveness', unit: '%', better: 'higher', },
    surfacing: { name: 'Trending-topic surfacing', group: 'Agentic proactiveness', unit: '%', better: 'higher', },
    mistake: { name: 'Mistake-prevention alert', group: 'Agentic proactiveness', unit: '%', better: 'higher', },
    idle: { name: 'Idle-moment silence', group: 'Agentic proactiveness', unit: '%', better: 'higher', },
  },
  stats: {
    totalTokens: { name: 'Total tokens per query', unit: 'tokens', better: 'lower', note: 'Figure 5 rounds to the nearest hundred tokens. Agent totals include cache reads.' },
    latency: { name: 'Time per query', unit: 'seconds', better: 'lower', note: 'Figure 6 reports elapsed time through APIs and coding subscriptions.' },
  },
  async fetch() {
    return paperChartRows(board.feed, 'dc1ef6d1698adcf3ffbc9c53fc543687fe2f7dca7f279343961386f10cd56fb6', rows);
  },
};
export default board;
