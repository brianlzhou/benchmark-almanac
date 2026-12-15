// AgentWorld (OpenAgents) tests multi-agent LLM teams in a 2D multiplayer role-playing game.
// The headline score is main suite task success rate (%) across 100 tasks from the live leaderboard
// bundled on agentworld.io. Partial success rate, causal collaboration effectiveness, augmented
// suite metrics, average rounds, and average chats are kept alongside the headline score.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://agentworld.io/';

const board: Leaderboard = {
  benchmark: 'agentworld-collaboration',
  url: 'https://agentworld.io/leaderboard',
  feed,
  terms: 'OpenAgents publishes the AgentWorld leaderboard at https://agentworld.io/leaderboard and releases the benchmark under MPL-2.0 at https://github.com/openagents-org/agentworld.',
  verified: 'Full 100-task main suite coverage verified by the AgentWorld authors.',
  parts: {
    augmented: {
      name: 'Augmented suite',
      unit: '%',
      note: 'Task success rate on the 100 augmented task variants.',
    },
  },
  stats: {
    psr: {
      name: 'Partial success rate',
      unit: '%',
      better: 'higher',
      note: 'Checkpoint-based partial success rate on the main suite.',
    },
    cce: {
      name: 'Causal collaboration effectiveness',
      unit: 'score',
      better: 'higher',
      note: 'Share of main suite actions judged to contribute causally.',
    },
    augmentedPsr: {
      name: 'Augmented partial success rate',
      unit: '%',
      better: 'higher',
    },
    augmentedCce: {
      name: 'Augmented causal collaboration effectiveness',
      unit: 'score',
      better: 'higher',
    },
    rounds: {
      name: 'Average rounds',
      unit: 'count',
      note: 'Average turns per task on the main suite.',
    },
    chats: {
      name: 'Average chats',
      unit: 'count',
      note: 'Average chat messages per task on the main suite.',
    },
  },
  async fetch() {
    const html = await fetchText(feed);
    const scriptPath = html.match(/src="(\/assets\/index-[^"]+\.js)"/)?.[1];
    if (!scriptPath) throw new Error('Missing AgentWorld main bundle script tag');
    const js = await fetchText(new URL(scriptPath, feed).toString());
    const marker = js.indexOf('partialSuccessRate:');
    if (marker < 0) throw new Error('Missing AgentWorld leaderboard array in bundle');
    const start = js.lastIndexOf('[{model:', marker);
    const end = js.indexOf('];', marker);
    if (start < 0 || end < 0) throw new Error('Could not locate AgentWorld leaderboard bounds');
    const chunk = js.slice(start, end + 1);
    const rows: LeaderboardRow[] = [];
    const entryRe = /\{model:"([^"]+)",main:\{successRate:([\d.]+),partialSuccessRate:([\d.]+),cce:([\d.]+)\},augmented:\{successRate:([\d.]+),partialSuccessRate:([\d.]+),cce:([\d.]+)\},rounds:([\d.]+),chats:([\d.]+)([^}]*)\}/g;
    for (const m of chunk.matchAll(entryRe)) {
      const provisional = /provisional:!0/.test(m[10]);
      rows.push({
        model: m[1],
        score: Number(m[2]),
        setting: provisional ? 'Provisional' : undefined,
        verified: !provisional,
        metrics: {
          psr: Number(m[3]),
          cce: Number(m[4]),
          augmented: Number(m[5]),
          augmentedPsr: Number(m[6]),
          augmentedCce: Number(m[7]),
          rounds: Number(m[8]),
          chats: Number(m[9]),
        },
      });
    }
    return checked(rows, 6);
  },
};

export default board;
