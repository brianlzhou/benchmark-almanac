// WritingBench (Spring Prompt): CC BY 4.0 machine-readable results feed.
// Headline score is ready_rate (% of customer messages ready to send), with 95% confidence intervals and sub-metrics.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://springprompt.com/benchmarks/writingbench';
const FEED = 'https://springprompt.com/data/writingbench/results.json';

interface SpringRecord {
  metric: string;
  model_name: string;
  value: number;
  ci_low?: number | null;
  ci_high?: number | null;
  observed_on?: string | null;
  reasoning_effort?: string | null;
}

const STAT_MAP: Record<string, string> = {
  human_rate: 'humanRate',
  ready_rate_fix: 'readyFix',
  right_rate: 'rightRate',
  bundle_ai: 'bundleAi',
  seconds_per_answer: 'seconds',
  'fail.human': 'readsAsAi',
  'fail.no_tells': 'aiTells',
  'fail.facts': 'factsError',
  'fail.length_format': 'formatError',
  'fail.brief': 'missedBrief',
  'fail.tone': 'wrongTone',
};

const board: Leaderboard = {
  benchmark: 'spring-prompt-writingbench',
  url: PAGE,
  feed: FEED,
  terms: 'Published by Spring Prompt under Creative Commons Attribution 4.0 International (CC BY 4.0); robots.txt allows /.',
  stats: {
    humanRate: { name: 'Sounds human', unit: '%', better: 'higher' },
    readyFix: { name: 'Ready with fix prompt', unit: '%', better: 'higher' },
    rightRate: { name: 'Right', unit: '%', better: 'higher' },
    bundleAi: { name: 'Four together AI score', unit: '%', better: 'lower' },
    seconds: { name: 'Time per answer', unit: 'seconds', better: 'lower' },
    readsAsAi: { name: 'Reads as AI', unit: '%', better: 'lower' },
    aiTells: { name: 'AI tells', unit: '%', better: 'lower' },
    factsError: { name: 'Facts dropped or invented', unit: '%', better: 'lower' },
    formatError: { name: 'Length or format error', unit: '%', better: 'lower' },
    missedBrief: { name: 'Missed the brief', unit: '%', better: 'lower' },
    wrongTone: { name: 'Wrong tone', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ results?: SpringRecord[] }>(FEED);
    const list = data.results ?? [];
    if (!list.length) throw new Error('Spring Prompt WritingBench results.json empty');
    const byModel = new Map<string, { score?: number; low?: number; high?: number; date?: string; setting?: string; cost?: number; tokens?: number; metrics: Record<string, number> }>();
    for (const r of list) {
      const m = r.model_name?.trim();
      if (!m || typeof r.value !== 'number' || !Number.isFinite(r.value)) continue;
      const rec = byModel.get(m) ?? { metrics: {} };
      if (r.metric === 'ready_rate') {
        rec.score = r.value;
        if (typeof r.ci_low === 'number' && typeof r.ci_high === 'number') {
          rec.low = r.ci_low;
          rec.high = r.ci_high;
        }
        if (r.observed_on && /^\d{4}-\d{2}-\d{2}$/.test(r.observed_on)) rec.date = r.observed_on;
        if (r.reasoning_effort && !/^provider default$/i.test(r.reasoning_effort)) rec.setting = r.reasoning_effort;
      } else if (r.metric === 'cost_per_answer') {
        rec.cost = r.value;
      } else if (r.metric === 'tokens_per_answer') {
        rec.tokens = r.value;
      } else if (STAT_MAP[r.metric]) {
        rec.metrics[STAT_MAP[r.metric]] = r.value;
      }
      byModel.set(m, rec);
    }
    const rows: LeaderboardRow[] = [];
    for (const [rawModel, rec] of byModel) {
      if (rec.score === undefined) continue;
      rows.push({
        model: guardAmbiguousModel(rawModel, rec.date),
        score: rec.score,
        ...(rec.date ? { date: rec.date } : {}),
        ...(rec.setting ? { setting: rec.setting } : {}),
        ...(rec.low !== undefined && rec.high !== undefined ? { low: rec.low, high: rec.high } : {}),
        ...(rec.cost !== undefined && rec.cost > 0 ? { cost: rec.cost } : {}),
        ...(rec.tokens !== undefined && rec.tokens > 0 ? { tokens: rec.tokens } : {}),
        ...(Object.keys(rec.metrics).length ? { metrics: rec.metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`Spring Prompt WritingBench has only ${rows.length} models`);
    return rows;
  },
};

export default board;
