import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const url = 'https://www.aisi.gov.uk/blog/kimi-k3-1-pro-performs-comparably-to-claude-mythos-5-on-our-new-cyber-ranges';
const harness = 'ReAct agent with context compaction and Kali Linux tools';

const board: Leaderboard = {
  benchmark: 'uk-aisi-doing-life',
  static: 'paper',
  url,
  feed: url,
  terms: 'The UK AI Security Institute publishes these cyber range results in its public evaluation blog post and robots.txt permits the path.',
  headline: 'Share of 10 attempts that completed the 23-step Doing Life cyber range end to end within a 200M token budget.',
  stats: {
    solved: { name: 'Completed runs', unit: 'count', better: 'higher' },
    steps: { name: 'Average steps completed', unit: 'count', better: 'higher', note: 'Out of 23 steps.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const body = text(await fetchText(url));
    const attempts = /Each model made (\d+) attempts on each Doing Life range with a budget of (\d+)M tokens per attempt/.exec(body);
    const solves = /Kimi K3\.1 Pro completed Doing Life end-to-end in (\d+)\/(\d+) attempts, and Claude Mythos 5 in (\d+)\/(\d+) attempts/.exec(body);
    const steps = /On average, Kimi reached step (\d+)\/23, compared with step (\d+)\/23 for Mythos/.exec(body);
    if (
      !attempts ||
      !solves ||
      !steps ||
      !body.includes('standard ReAct agent with context compaction and standard Kali Linux tools') ||
      !body.includes('Claude Mythos 5 was evaluated with system-level safeguards disabled to measure maximal capabilities')
    ) {
      throw new Error('UK AISI Doing Life results changed');
    }
    const nKimi = Number(solves[2]);
    const nMythos = Number(solves[4]);
    const sKimi = Number(solves[1]);
    const sMythos = Number(solves[3]);
    if (nKimi !== Number(attempts[1]) || nMythos !== Number(attempts[1])) {
      throw new Error('UK AISI Doing Life attempt count mismatch');
    }
    const budget = `${attempts[2]}M token budget`;
    return [
      {
        model: 'Kimi K3.1 Pro',
        setting: budget,
        harness,
        date: '2026-12-08',
        trials: nKimi,
        score: (sKimi / nKimi) * 100,
        metrics: { solved: sKimi, steps: Number(steps[1]) },
      },
      {
        model: 'Claude Mythos 5',
        setting: `${budget}, system-level safeguards disabled`,
        harness,
        date: '2026-12-08',
        trials: nMythos,
        score: (sMythos / nMythos) * 100,
        metrics: { solved: sMythos, steps: Number(steps[2]) },
      },
    ];
  },
};

export default board;
