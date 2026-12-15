import type { Leaderboard } from './types.ts';
import { jsonAt } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const url = 'https://openttd-bench.pages.dev/';
const feed = url + 'assets/index-BqJk_RRI.js';
interface Duel {
  label: string; route: string; score: number; earlyQuit: boolean;
  final: { year: number; profit: number }; opponentProfit: number; agentMinutes: number;
  quitBoundary: { secondsBeforeExit: number } | null;
}
const board: Leaderboard = {
  benchmark: 'openttd-bench', static: 'paper', url, feed,
  terms: 'The OpenTTD Bench team embeds the scored duel series in its published project page.',
  headline: 'Published 1960 score for each ten-year seed-101 duel against AAAHogEx v115 at 0.75× speed.',
  stats: {
    profit: { name: 'Final operating profit', unit: 'score', better: 'higher', note: 'In-game dollars, not API costs.' },
    opponentProfit: { name: 'Opponent operating profit', unit: 'score', note: 'In-game dollars.' },
    minutes: { name: 'Agent time', unit: 'minutes' },
    earlyQuit: { name: 'Quit early', unit: 'count', note: '1 if the agent quit before 1960, otherwise 0.' },
    beforeExit: { name: 'Last progress sample before exit', unit: 'seconds' },
  },
  reference: ['Codex 0.162.1'],
  async fetch() {
    // Read the embedded JSON. The other chart series give profits or traces, without a published score.
    const js = await fetchText(feed);
    const start = js.indexOf('[{"id":"gpt54","label":"GPT-5.4"');
    if (start < 0 || !js.includes('One seed-101 duel per model') || !js.includes('All five used Codex 0.162.1 with high reasoning') ||
        !js.includes('AAAHogEx v115 opponent') || !js.includes('regular (0.75×) speed')) throw new Error('OpenTTD duel protocol changed');
    const duels = jsonAt<Duel[]>(js, start);
    if (duels.length !== 5) throw new Error('Expected the five-model OpenTTD comparison');
    return checkedRows(duels.map(r => {
      if (r.final.year !== 1960 || ![r.score, r.final.profit, r.opponentProfit, r.agentMinutes].every(Number.isFinite) ||
          r.earlyQuit !== (r.quitBoundary !== null) || r.score < 0 || r.score > 1 || !r.route) throw new Error('Invalid OpenTTD duel');
      const metrics: Record<string, number> = { profit: r.final.profit, opponentProfit: r.opponentProfit,
        minutes: r.agentMinutes, earlyQuit: Number(r.earlyQuit) };
      if (r.quitBoundary) metrics.beforeExit = r.quitBoundary.secondsBeforeExit;
      return { model: r.label, score: r.score, trials: 1, harness: 'Codex 0.162.1',
        setting: 'high, seed 101, 0.75×, ' + r.route, metrics };
    }), 5, 'OpenTTD');
  },
};
export default board;
