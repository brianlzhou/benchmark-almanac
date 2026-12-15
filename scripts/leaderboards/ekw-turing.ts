// EKWbench (now published as EKW Frontier at bench.turing.com/ekw-frontier/leaderboard/) ranks model and harness
// combinations by average verifier-weighted reward. Turing embeds its ranking, uncertainty and trial economics in the page.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const feed = "https://bench.turing.com/ekw-frontier/leaderboard/";

const board: Leaderboard = {
  benchmark: "ekw-turing",
  url: feed,
  feed,
  terms: "The publisher gives no reuse license on the benchmark page. https://bench.turing.com/ekw-frontier/leaderboard/ The robots.txt URL serves the site HTML.",
  stats: {
    allCore: { name: 'All-core reward', unit: '%', better: 'higher' },
    verifierPass: { name: 'Verifier pass rate', unit: '%', better: 'higher' },
    toolCalls: { name: 'Tool calls', unit: 'count' },
  },
  chart: {
    title: 'Reward vs. cost',
    x: { key: 'cost', label: 'API cost', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Reward', unit: '%', better: 'higher' },
    note: 'Turing plots soft-gated reward against API cost across trials.',
  },
  async fetch() {
    const html = await fetchText(feed);
    const rows = [...html.matchAll(/<li data-model="([^"]+)" data-board-rank="\d+" data-sort-score="([\d.]+)" data-sort-all_core="([\d.]+)" data-sort-cost="([\d.]+)" data-sort-output_tokens="(\d+)" data-sort-tool_calls="([\d.]+)"[^>]*>([\s\S]*?)<\/details>/g)]
      .map(([, model, reward, core, cost, tokens, calls, body]) => {
        const detail = text(body);
        const config = detail.match(/evaluated [A-Za-z]+ \d{4}\s+(.+?)\s*·\s*reasoning:\s*(\w+)\s*·\s*(\d+)\s*trials/);
        const interval = detail.match(/Reward\s*[\d.]+%\s*±([\d.]+)\s*pts/);
        const verifier = detail.match(/Verifier pass\s*([\d.]+)%/);
        if (!config || !interval || !verifier) throw new Error('Incomplete EKW result for ' + model);
        const score = Number(reward) * 100, error = Number(interval[1]);
        const harness = config[1].replace(/^([a-z0-9-]+)\.[a-z0-9-]+\s+(?=\1\b)/i, '');
        return {
          model,
          harness,
          setting: config[2],
          trials: Number(config[3]),
          score,
          low: score - error,
          high: score + error,
          cost: Number(cost),
          tokens: Number(tokens),
          metrics: { allCore: Number(core) * 100, verifierPass: Number(verifier[1]), toolCalls: Number(calls) },
        };
      });
    if (rows.length < 6) throw new Error('Missing EKW configurations');
    return rows;
  },
};

export default board;
