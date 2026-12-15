// InsightBench §2.2 names LLaMA-3-Eval as the primary correctness measure.
// Equation 1 scores recovery against ground-truth insights. Table 1 also
// reports ROUGE-1 and separate summary scores for the same 100 datasets.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedRows } from '../lib/boards/published-arxiv.ts';

const feed = 'https://arxiv.org/html/2407.06423';
const gpt4o = 'GPT-4o (snapshot unspecified)';

export function parsePaper(html: string): LeaderboardRow[] {
  for (const item of [
    '<title>InsightBench: Evaluating Business Analytics Agents Through Multi-Step Insight Generation</title>',
    'We use LLaMA-3-Eval as the primary metric to measure the correctness of agent-provided insights.',
    'average the scores for all the ground-truth insights',
    'We average the summary-level and insight-level scores for all 100 datasets',
    'Pandas Agent (PA)', 'AgentPoirot</em> (Ours).</span>',
    '>gpt-4-turbo-2024-04-09</span>', '>gpt-3.5-turbo-0125</span>',
    'All results are reported for the sampling temperature of 0.0',
    'We repeat all our experiments for 5 seeds and report the mean and standard deviation',
  ]) {
    if (!html.includes(item)) throw new Error('InsightBench protocol changed: ' + item);
  }
  // §3.1 defines the two agents. Omit the generic-goal and non-diverse
  // follow-up ablations. §3.2 footnote 4 gives the two Turbo snapshots.
  return publishedRows(html, [{
    anchor: 'S4.T1', digest: '95fb211cc3293d9d1bb8', figureDigest: '43f24ce1c86cf55fa3a8',
    rows: [2, 3, 5, 7, 9], model: 0, score: 2, trialCount: 5,
    names: {
      2: gpt4o, 3: gpt4o, 5: 'gpt-4-turbo-2024-04-09', 7: 'gpt-3.5-turbo-0125', 9: 'llama-3-70b',
    },
    harness: 'AgentPoirot', harnessNames: { 2: 'Pandas Agent' },
    setting: 'Temperature 0.0, five seeds',
    metrics: {
      insightSd: [2, 1, 'std'], insightRouge: 1, insightRougeSd: [1, 1, 'std'],
      summaryRouge: 3, summaryRougeSd: [3, 1, 'std'], summaryEval: 4, summaryEvalSd: [4, 1, 'std'],
    },
  }]);
}

export default {
  benchmark: 'insightbench', static: 'paper', feed, url: feed + '#S4.T1',
  terms: 'The InsightBench authors report these results in Table 1. ' + PAPER_TERMS,
  headline: 'Insight-level LLaMA-3-Eval measures how well each agent recovers the reference insights across all 100 datasets. The authors report the mean over five seeds.',
  harnesses: 'system',
  aliases: { 'gpt-4-turbo-2024-04-09': 'gpt-4-turbo-apr-2024', 'gpt-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024' },
  stats: {
    insightSd: { name: 'Insight-level LLaMA-3-Eval standard deviation', unit: 'score' },
    insightRouge: { name: 'Insight-level ROUGE-1', unit: 'score', better: 'higher' },
    insightRougeSd: { name: 'Insight-level ROUGE-1 standard deviation', unit: 'score' },
    summaryRouge: { name: 'Summary-level ROUGE-1', unit: 'score', better: 'higher' },
    summaryRougeSd: { name: 'Summary-level ROUGE-1 standard deviation', unit: 'score' },
    summaryEval: { name: 'Summary-level LLaMA-3-Eval', unit: 'score', better: 'higher' },
    summaryEvalSd: { name: 'Summary-level LLaMA-3-Eval standard deviation', unit: 'score' },
  },
  async fetch() { return parsePaper(await paperHtml(feed)); },
} satisfies Leaderboard;
