// Tinybird AI SQL Benchmark: analytical ClickHouse SQL benchmark leaderboard from llm-benchmark.tinybird.live.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAt, nextFlight } from '../lib/html.ts';
import { guardModelSnapshot } from '../lib/boards/lb-w2-news-snapshot.ts';

const URL = 'https://llm-benchmark.tinybird.live/';

interface TinybirdEntry {
  model: string;
  provider?: string;
  name?: string;
  totalQueries?: number;
  avgExecutionTime?: number;
  avgTimeToFirstToken?: number;
  avgTotalDuration?: number;
  avgTokens?: number;
  avgAttempts?: number;
  successRate?: number;
  firstAttemptRate?: number;
  efficiencyScore?: number;
  exactnessScore?: number;
  score: number;
}

const board: Leaderboard = {
  benchmark: 'tinybird-ai-sql-benchmark',
  url: URL,
  feed: URL,
  terms: 'Tinybird publishes this open-source benchmark leaderboard with no robots.txt restrictions. The project README offers CC BY 4.0 or Apache 2.0 with attribution. https://github.com/tinybirdco/llm-benchmark#license',
  aliases: {
    'gemini-2.5-pro-preview-05-06': 'gemini-2-5-pro-may-2025',
    'deepseek-chat-v3.1': 'deepseek-v3-1',
  },
  stats: {
    exactness: { name: 'Exactness score', unit: '%', better: 'higher', note: 'Query output exactness against the human SQL baseline.' },
    efficiency: { name: 'Efficiency score', unit: '%', better: 'higher', note: 'Query execution efficiency relative to the human baseline.' },
    successRate: { name: 'Success rate', unit: '%', better: 'higher', note: 'Share of prompts producing a valid executable SQL query.' },
    firstAttemptRate: { name: 'First-attempt success', unit: '%', better: 'higher', note: 'Share of prompts solved on the first generation attempt.' },
    executionTime: { name: 'Execution time', unit: 'seconds', better: 'lower', note: 'Average ClickHouse query execution time.' },
    ttft: { name: 'Time to first token', unit: 'seconds', better: 'lower' },
    duration: { name: 'Total duration', unit: 'seconds', better: 'lower', note: 'Average end-to-end generation and execution duration per prompt.' },
    attempts: { name: 'Average attempts', unit: 'count', better: 'lower' },
  },

  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const flight = nextFlight(html);
    const marker = flight.indexOf('"exactnessScore":');
    if (marker < 0) throw new Error('Tinybird AI SQL Benchmark payload not found in page');
    const arrStart = flight.lastIndexOf('[{"model":', marker);
    if (arrStart < 0) throw new Error('Tinybird model array start not found');
    const entries = jsonAt<TinybirdEntry[]>(flight, arrStart);

    const hasDated4oMini = entries.some((e) => /^gpt-4o-mini-2024-07-18$/i.test(e.model ?? ''));
    const rows: LeaderboardRow[] = [];
    for (const r of entries) {
      if (!r.model || r.provider === 'human' || typeof r.score !== 'number' || !Number.isFinite(r.score)) continue;
      let raw = r.model.trim();
      let setting: string | undefined;
      if (/^o3-mini-high$/i.test(raw)) {
        raw = 'o3-mini';
        setting = 'high';
      } else if (/^qwen3-max-thinking$/i.test(raw)) {
        raw = 'qwen3-max';
        setting = 'thinking';
      } else if (/^gemini-3\.1-flash-lite-preview$/i.test(raw)) {
        raw = 'gemini-3.1-flash-lite';
        setting = 'preview';
      } else if (/^qwen3\.5-plus-02-15$/i.test(raw)) {
        raw = 'qwen3.5-plus';
        setting = '2026-02-15';
      } else if (/^qwen3\.5-plus-20260420$/i.test(raw)) {
        raw = 'qwen3.5-plus';
        setting = '2026-04-20';
      } else if (/^claude-4\.5-sonnet$/i.test(raw)) {
        setting = r.provider ? `${r.provider}, claude-4.5-sonnet` : 'claude-4.5-sonnet';
      }
      let model = guardModelSnapshot(raw);
      if (/^qwen-plus$/i.test(raw)) {
        model = 'qwen-plus (snapshot unspecified)';
      } else if (/^qwen-plus-2025-07-28$/i.test(raw)) {
        model = 'qwen-plus-2025-07-28 (jul-2025)';
      } else if (/^gemini-(neon|helium)-latest$/i.test(raw)) {
        model = raw + ' (moving alias)';
      } else if (hasDated4oMini && /^gpt-4o-mini$/i.test(raw)) {
        model = 'gpt-4o-mini (undated)';
      }
      const metrics: Record<string, number> = {};
      if (typeof r.exactnessScore === 'number' && Number.isFinite(r.exactnessScore)) metrics.exactness = r.exactnessScore;
      if (typeof r.efficiencyScore === 'number' && Number.isFinite(r.efficiencyScore)) metrics.efficiency = r.efficiencyScore;
      if (typeof r.successRate === 'number' && Number.isFinite(r.successRate)) metrics.successRate = r.successRate;
      if (typeof r.firstAttemptRate === 'number' && Number.isFinite(r.firstAttemptRate)) metrics.firstAttemptRate = r.firstAttemptRate;
      if (typeof r.avgExecutionTime === 'number' && Number.isFinite(r.avgExecutionTime)) metrics.executionTime = r.avgExecutionTime;
      if (typeof r.avgTimeToFirstToken === 'number' && Number.isFinite(r.avgTimeToFirstToken)) metrics.ttft = r.avgTimeToFirstToken;
      if (typeof r.avgTotalDuration === 'number' && Number.isFinite(r.avgTotalDuration)) metrics.duration = r.avgTotalDuration;
      if (typeof r.avgAttempts === 'number' && Number.isFinite(r.avgAttempts)) metrics.attempts = r.avgAttempts;

      rows.push({
        model,
        score: r.score,
        ...(setting ? { setting } : {}),
        ...(typeof r.totalQueries === 'number' && r.totalQueries > 0 ? { trials: Math.round(r.totalQueries) } : {}),
        ...(typeof r.avgTokens === 'number' && r.avgTokens > 0 ? { tokens: r.avgTokens } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return rows;
  },
};

export default board;
