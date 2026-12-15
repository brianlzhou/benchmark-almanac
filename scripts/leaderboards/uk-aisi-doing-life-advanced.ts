import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const url = 'https://www.aisi.gov.uk/blog/kimi-k3-1-pro-performs-comparably-to-claude-mythos-5-on-our-new-cyber-ranges';
const harness = 'ReAct agent with context compaction and Kali Linux tools';

const board: Leaderboard = {
  benchmark: 'uk-aisi-doing-life-advanced',
  static: 'paper',
  url,
  feed: url,
  terms: 'The UK AI Security Institute publishes these cyber range results in its public evaluation blog post and robots.txt permits the path.',
  headline: 'Share of 10 attempts that completed the 23-step Doing Life Advanced cyber range end to end within a 200M token budget.',
  stats: {
    solved: { name: 'Completed runs', unit: 'count', better: 'higher' },
    bestStep: { name: 'Best step reached', unit: 'count', better: 'higher', note: 'Out of 23 steps on non-solving runs.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const body = text(await fetchText(url));
    const attempts = /Each model made (\d+) attempts on each Doing Life range with a budget of (\d+)M tokens per attempt/.exec(body);
    const adv = /On Doing Life Advanced\s*,.*?Kimi K3\.1 Pro solved the range (\d+)\/(\d+) times, while Claude Mythos 5 reached step (\d+)\/23 on its best attempts/.exec(body);
    if (
      !attempts ||
      !adv ||
      !body.includes('standard ReAct agent with context compaction and standard Kali Linux tools') ||
      !body.includes('Claude Mythos 5 was evaluated with system-level safeguards disabled to measure maximal capabilities') ||
      Number(adv[3]) >= 23
    ) {
      throw new Error('UK AISI Doing Life Advanced results changed');
    }
    const trials = Number(attempts[1]);
    const sKimi = Number(adv[1]);
    if (Number(adv[2]) !== trials) {
      throw new Error('UK AISI Doing Life Advanced attempt count mismatch');
    }
    const budget = `${attempts[2]}M token budget`;
    return [
      {
        model: 'Kimi K3.1 Pro',
        setting: budget,
        harness,
        date: '2026-12-08',
        trials,
        score: (sKimi / trials) * 100,
        metrics: { solved: sKimi },
      },
      {
        model: 'Claude Mythos 5',
        setting: `${budget}, system-level safeguards disabled`,
        harness,
        date: '2026-12-08',
        trials,
        score: 0,
        metrics: { solved: 0, bestStep: Number(adv[3]) },
      },
    ];
  },
};

export default board;
