// Questflow ranks financial agents by strict pass rate across all tasks. The page embeds official scores, pillar scores, test times, costs and intervals.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
interface Run {displayName: string; overall: number; strictPass: number; overallPartial: number; costPerTaskUsd: number; medianLatencyMs: number; meanToolCalls: number; taskCount: number; testTime: number; overallCi95: number[]; pillars: {pillar: string; score: number | null}[]}

const feed = "https://next.questflow.ai/benchmark?version=legacy";
const board: Leaderboard = {
  benchmark: 'questflow-finance-benchmark',
  url: "https://next.questflow.ai/benchmark?version=legacy",
  feed,
  terms: "The site allows crawling. Questflow limits platform use to personal, noncommercial, or qualifying internal business use. I found no separate public data license. https://docs.questflow.ai/terms-of-use",
  headline: 'Strict pass rate on the 179-task release. The later 12-task pilot uses partial credit and a different scoring method.',
  parts: { FINANCIAL: 'Financial Analysis', MARKET_SIGNAL: 'Market & Signal' },
  stats: {
    overall: { name: 'Overall score', unit: 'score', better: 'higher' },
    partial: { name: 'Partial pass rate', unit: '%', better: 'higher' },
    latency: { name: 'Median latency', unit: 'seconds', better: 'lower' },
    meanToolCalls: { name: 'Mean tool calls', unit: 'count' },
    efficiency: { name: 'Efficiency score', unit: 'score', better: 'higher', note: 'Weighted score from 0 to 100 combining log cost per task (70%) and log median latency (30%).' },
  },
  chart: {
    title: 'Strict pass rate vs. efficiency',
    x: { key: 'efficiency', label: 'Efficiency score', unit: 'score', better: 'higher' },
    y: { key: 'score', label: 'Strict pass rate', unit: '%', better: 'higher' },
    note: 'Strict pass rate against efficiency score (70% log cost score and 30% log speed score), matching the Score vs efficiency chart on Questflow.',
  },
  aliases: { 'MiniMax M3.1 Flash (free)': 'minimax-m3-1-flash' },
  async fetch() {
    const html = await fetchText(feed);
    const json = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
    if (!json) throw new Error('Missing embedded Questflow board');
    const data = JSON.parse(json).props.pageProps.board;
    if (data.benchmarkVersion !== 'fa-bench-0.1.0' || data.batchKind !== 'RELEASE' || data.paperSize !== 179 ||
        data.rows.length !== 11 || !data.current) throw new Error('Missing official rankings');
    const logScore = (v: number, lo: number, hi: number) => Math.round(100 * Math.min(1, Math.max(0, 1 - Math.log10(Math.max(v, lo) / lo) / Math.log10(hi / lo))) * 10) / 10;
    const seen = new Set<string>();
    const percentage = (n: number) => Number.isFinite(n) && n >= 0 && n <= 100;
    return data.rows.map((r: Run) => {
      if (!r.displayName || r.taskCount !== 179 || ![r.overall, r.strictPass, r.overallPartial, r.costPerTaskUsd, r.medianLatencyMs, r.testTime, r.meanToolCalls].every(Number.isFinite) ||
          !Array.isArray(r.overallCi95) || r.overallCi95.length !== 2 ||
          ![r.strictPass, r.overall, r.overallPartial, ...r.overallCi95].every(percentage) ||
          r.overallCi95[0] > r.overall || r.overallCi95[1] < r.overall ||
          r.costPerTaskUsd < 0 || r.medianLatencyMs < 0 || r.meanToolCalls < 0 ||
          !Number.isSafeInteger(r.testTime) || r.testTime < Date.UTC(2020, 0) || r.testTime >= Date.UTC(2100, 0) ||
          typeof r.displayName !== 'string' || !r.displayName.trim() || seen.has(r.displayName.trim()) ||
          !Array.isArray(r.pillars)) throw new Error('Incomplete Questflow result');
      seen.add(r.displayName.trim());
      const keys = new Set(r.pillars.map(p => p.pillar));
      if (keys.size !== r.pillars.length || !keys.has('FINANCIAL') || !keys.has('MARKET_SIGNAL') ||
          r.pillars.some(p => p.pillar === 'EXPERT_PATTERN' ? p.score !== null :
            !['FINANCIAL', 'MARKET_SIGNAL'].includes(p.pillar) || (p.score !== null && !percentage(p.score))))
        throw new Error('Unexpected Questflow pillars');
      const latency = r.medianLatencyMs / 1000;
      const efficiency = Math.round((0.7 * logScore(r.costPerTaskUsd, 0.01, 10) + 0.3 * logScore(latency, 10, 1800)) * 10) / 10;
      const metrics: Record<string, number> = { overall: r.overall, partial: r.overallPartial, overallCiLow: r.overallCi95[0], overallCiHigh: r.overallCi95[1], latency, meanToolCalls: r.meanToolCalls, efficiency };
      for (const p of r.pillars) if (p.score != null) metrics[p.pillar] = p.score;
      return { model: r.displayName, score: r.strictPass, cost: r.costPerTaskUsd,
        date: new Date(r.testTime).toISOString().slice(0,10), metrics };
    });
  },
};
export default board;
