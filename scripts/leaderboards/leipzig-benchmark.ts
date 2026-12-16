// The default URL follows the newest report. The two dated pages compare setups on all
// 100 problems. May pass-at-k and ten-run stability have separate denominators.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { leipzigRows } from '../lib/boards/leipzig.ts';

const september = 'https://math.sciencebench.ai/benchmarks/2026-09-28';
const december = 'https://math.sciencebench.ai/benchmarks/2026-12-16';
const terms = 'ScienceBench publishes these results as public HTML. Its terms at https://math.sciencebench.ai/terms cover chat credit packs.';
const board: Leaderboard = {
  benchmark: 'leipzig-benchmark',
  url: september,
  feed: september,
  terms,
  sources: {
    december: { name: 'ScienceBench December 2026', url: december + '#results', feed: december, published: '2026-12-16', terms },
  },
  headline: 'Each score covers all 100 problems, including failures. The September comparison allowed Gemini 3.8 Flash a second attempt. December Gemini 4 runs could continue past 64k tokens per request up to the stated cap.',
  exactMetrics: ['reportedTokens', 'outputCapTokens'],
  stats: {
    failures: { name: 'September failures', unit: 'count', better: 'lower', note: 'An API error or timeout left the problem unanswered.' },
    wrongAnswers: { name: 'Wrong answers', unit: 'count', better: 'lower', note: 'Completed answers that disagree with the reference in the December report.' },
    toolCallLimit: { name: 'Tool-call limit', unit: 'count', better: 'lower', note: 'Google stopped the answer at the tool-call limit.' },
    tokenCap: { name: 'Cut off at the output cap', unit: 'count', better: 'lower' },
    noAnswer: { name: 'No answer', unit: 'count', better: 'lower', note: 'The December report counts persistent failures separately.' },
    persistentFailures: { name: 'Persistent failures', unit: 'count', better: 'lower', note: 'All five requests ended in a Google or server error.' },
    webSearch: { name: 'Web search enabled', unit: 'count', note: '1 means available and 0 means disabled.' },
    codeExecution: { name: 'Code execution enabled', unit: 'count', note: '1 means available and 0 means disabled.' },
    levelsBelowMax: { name: 'Thinking levels below the maximum', unit: 'count', note: '0 marks the highest effort. ScienceBench counts each unfilled dot as one level below it. September alone identifies only maximum settings.' },
    maxOutputMarked: { name: 'September maximum output allowance', unit: 'count', note: '1 means ScienceBench marked this allowance as the maximum for the model. 0 means no mark.' },
    outputCapK: { name: 'Output cap (k tokens)', unit: 'count', note: 'The number before k in the report. September lists no cap for Grok-4.3 and gives Gemini 3.8 Flash an exact cap of 65,536 tokens.' },
    outputCapTokens: { name: 'Output cap in individual tokens', unit: 'tokens' },
    thinkingBudgetK: { name: 'Thinking budget (k tokens)', unit: 'count', note: 'September lists a separate thinking budget for Claude Opus 4.6. Its high-effort Claude runs used an advisory 100k budget.' },
    totalTokens: { name: 'Total tokens per problem', unit: 'tokens', better: 'lower', note: 'Approximate. Divide the rounded total by 100, including retries and continuations. Missing or estimated usage can affect the result.' },
    inputTokens: { name: 'Input tokens per problem', unit: 'tokens', better: 'lower', note: 'Approximate. A displayed 0.0M rounds to zero. September estimates Claude Fable 5.1 and Opus 5 input from billing and warns that output may be incomplete.' },
    reportedTokens: { name: 'Reported tokens across 100 problems', unit: 'tokens', note: 'The September table supplies an unrounded sort value. Some requests have missing or estimated usage.' },
    attempts: { name: 'September solver attempts', unit: 'count', better: 'lower', note: 'GPT-6 Astra Pro reused two answers counted under GPT-6 Astra.' },
    requests: { name: 'December requests', unit: 'count', note: 'Includes retries and continuations across the 100 problems.' },
    missingUsage: { name: 'Failed requests without usage counts', unit: 'count', better: 'lower' },
    estimatedUsage: { name: 'Attempts with estimated usage', unit: 'count' },
    zeroUsage: { name: 'Failed calls reporting zero tokens', unit: 'count' },
    reused: { name: 'Answers counted under another model', unit: 'count' },
  },
  async fetch() {
    const previous = await fetchText(september);
    return leipzigRows(previous, await fetchText(december));
  },
};
export default board;
